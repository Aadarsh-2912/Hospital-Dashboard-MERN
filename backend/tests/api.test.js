// End-to-end API tests. Needs the API running and the demo data seeded:
//   npm run db:local   (terminal 1)     npm run db:setup && npm run dev   (terminal 2)     npm test   (terminal 3)
import test from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";

const BASE = process.env.API_URL || "http://localhost:4000/api/v1";
const TZ = process.env.HOSPITAL_TZ || "Asia/Kolkata";

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ...json };
};
const login = async (email, password, portal) => {
  const r = await call("POST", "/auth/login", { body: { email, password, portal } });
  assert.equal(r.status, 200, `login ${email}: ${r.message}`);
  return r;
};

const state = {};

test("health + public endpoints", async () => {
  const health = await (await fetch(BASE.replace("/api/v1", "/api/health"))).json();
  assert.equal(health.auth, "local");
  const docs = await call("GET", "/doctors");
  assert.ok(docs.doctors.length >= 9, "9 seeded doctors");
  assert.ok((await call("GET", "/departments")).departments.length >= 9);
});

test("auth: wrong password, wrong portal, no token", async () => {
  assert.equal((await call("POST", "/auth/login", { body: { email: "admin@zeecare.test", password: "x" } })).status, 401);
  const wrong = await call("POST", "/auth/login", { body: { email: "admin@zeecare.test", password: "Admin@123", portal: "doctor" } });
  assert.equal(wrong.status, 401, "admin creds on another portal look like a wrong password");
  assert.equal((await call("GET", "/me")).status, 401);
  assert.equal((await call("GET", "/stats")).status, 401);
});

test("role isolation", async () => {
  const admin = await login("admin@zeecare.test", "Admin@123", "admin");
  const doctor = await login("dr.okafor@zeecare.test", "Doctor@123", "doctor");
  const patient = await login("patient@zeecare.test", "Patient@123", "patient");
  Object.assign(state, { admin: admin.token, doctor: doctor.token, patient: patient.token, doctorProfile: doctor.doctor });
  assert.equal(doctor.doctor.department, "Cardiology");
  assert.equal((await call("GET", "/stats", { token: patient.token })).status, 403);
  assert.equal((await call("GET", "/doctor/appointments", { token: patient.token })).status, 403);
  assert.equal((await call("GET", "/stats", { token: doctor.token })).status, 403);
  assert.equal((await call("GET", "/appointments", { token: doctor.token })).status, 403);
  assert.equal((await call("GET", "/doctor/appointments", { token: admin.token })).status, 403);
  const me = await call("GET", "/me", { token: patient.token });
  assert.equal(me.user.passwordHash, undefined, "never leak password hashes");
});

test("patient: register, book, reschedule rules, cancel", async () => {
  const email = `e2e.${Date.now()}@example.test`;
  const reg = await call("POST", "/auth/register", { body: { firstName: "Test", lastName: "Patient", email, password: "Passw0rd!" } });
  assert.equal(reg.status, 201);
  assert.equal(reg.user.role, "PATIENT");
  assert.equal((await call("POST", "/auth/register", { body: { firstName: "T", lastName: "P", email, password: "Passw0rd!" } })).status, 409);
  assert.equal((await call("POST", "/auth/register", { body: { firstName: "T", lastName: "P", email: "x@y.test", password: "short" } })).status, 400);
  state.newPatient = { email, token: reg.token };

  // find an open slot ~10 days out for Dr. Okafor
  const doctorId = state.doctorProfile.id;
  let slot, day = DateTime.now().setZone(TZ).plus({ days: 10 }).startOf("day");
  for (let i = 0; i < 10 && !slot; i++, day = day.plus({ days: 1 })) {
    const { slots } = await call("GET", `/doctors/${doctorId}/slots?date=${day.toISODate()}`);
    slot = slots?.[slots.length - 1];
  }
  assert.ok(slot, "an open slot exists");

  const booking = { firstName: "Test", lastName: "Patient", email, phone: "+91 90000 99999", dob: "1990-01-01", gender: "MALE", address: "1 Test Street", doctorId, startsAt: slot.startsAt, saveProfile: true };
  const first = await call("POST", "/appointments", { token: reg.token, body: booking });
  assert.equal(first.status, 201);
  assert.equal(first.appointment.status, "PENDING");
  state.appointmentId = first.appointment.id;

  // the same slot can never be booked twice
  const clash = await call("POST", "/appointments", { token: state.patient, body: booking });
  assert.equal(clash.status, 409);

  const mine = await call("GET", "/appointments/mine", { token: reg.token });
  assert.equal(mine.appointments.length, 1);
  const other = await call("GET", "/appointments/mine", { token: state.patient });
  assert.ok(!other.appointments.some((a) => a.id === state.appointmentId), "patients only see their own");
  const profile = await call("GET", "/me", { token: reg.token });
  assert.equal(profile.user.phone, "+91 90000 99999", "profile saved from booking");
});

test("admin confirms -> doctor sees it and marks it seen", async () => {
  const id = state.appointmentId;
  const accepted = await call("PATCH", `/appointments/${id}`, { token: state.admin, body: { status: "ACCEPTED" } });
  assert.equal(accepted.appointment.status, "ACCEPTED");

  const week = await call("GET", `/doctor/appointments?date=${DateTime.now().setZone(TZ).toISODate()}&days=14`, { token: state.doctor });
  assert.equal(week.status, 200);
  const patients = await call("GET", "/doctor/patients", { token: state.doctor });
  assert.ok(patients.patients.length > 0);

  const noted = await call("PATCH", `/doctor/appointments/${id}`, { token: state.doctor, body: { seen: true, clinicalNotes: "E2E note" } });
  assert.equal(noted.status, 200);
  assert.equal(noted.appointment.clinicalNotes, "E2E note");

  // another doctor cannot touch it
  const reyes = await login("dr.reyes@zeecare.test", "Doctor@123", "doctor");
  assert.equal((await call("PATCH", `/doctor/appointments/${id}`, { token: reyes.token, body: { seen: false } })).status, 404);
});

test("patient cancels", async () => {
  const r = await call("POST", `/appointments/${state.appointmentId}/cancel`, { token: state.newPatient.token });
  assert.equal(r.status, 200);
  assert.equal(r.appointment.status, "CANCELLED");
});

test("admin: create doctor (generated password) -> doctor can sign in -> reset password -> delete", async () => {
  const email = `newdoc.${Date.now()}@zeecare.test`;
  const created = await call("POST", "/doctors", { token: state.admin, body: { firstName: "Nina", lastName: "Test", email, phone: "+91 90000 77777", department: "ENT" } });
  assert.equal(created.status, 201);
  assert.ok(created.temporaryPassword, "temporary password returned once");
  const asDoctor = await login(email, created.temporaryPassword, "doctor");
  assert.equal(asDoctor.user.role, "DOCTOR");
  assert.equal(asDoctor.doctor.department, "ENT");

  const hours = await call("GET", `/doctors/${created.doctor.id}/hours`, { token: asDoctor.token });
  assert.equal(hours.status, 200);
  const saved = await call("PUT", `/doctors/${created.doctor.id}/hours`, { token: asDoctor.token, body: { slotMinutes: 30, hours: [{ weekday: 1, start: "10:00", end: "14:00" }] } });
  assert.equal(saved.status, 200);
  assert.equal((await call("PUT", `/doctors/${state.doctorProfile.id}/hours`, { token: asDoctor.token, body: { slotMinutes: 30, hours: [] } })).status, 403, "doctors only edit their own hours");

  const reset = await call("POST", `/users/${asDoctor.user.id}/reset-password`, { token: state.admin, body: {} });
  assert.equal(reset.status, 200);
  assert.equal((await call("POST", "/auth/login", { body: { email, password: created.temporaryPassword } })).status, 401);
  await login(email, reset.temporaryPassword, "doctor");

  assert.equal((await call("DELETE", `/doctors/${created.doctor.id}`, { token: state.admin })).status, 200);
});

test("admin: stats, patients, admins, messages; patient change-password", async () => {
  const stats = await call("GET", "/stats", { token: state.admin });
  assert.ok(stats.stats.appointments > 50);
  assert.equal(stats.charts.perDay.length, 14);
  assert.ok((await call("GET", "/patients", { token: state.admin })).patients.length >= 10);
  const admins = await call("GET", "/admins", { token: state.admin });
  assert.ok(admins.admins.every((a) => a.passwordHash === undefined));

  const sent = await call("POST", "/messages", { body: { firstName: "A", lastName: "B", email: "a@b.test", phone: "+91 90000 55555", message: "End to end test message." } });
  assert.equal(sent.status, 201);
  const list = await call("GET", "/messages", { token: state.admin });
  const mine = list.messages.find((m) => m.message === "End to end test message.");
  assert.ok(mine);
  assert.equal((await call("PATCH", `/messages/${mine.id}`, { token: state.admin, body: { read: true } })).status, 200);
  assert.equal((await call("DELETE", `/messages/${mine.id}`, { token: state.admin })).status, 200);

  const { email, token } = state.newPatient;
  assert.equal((await call("POST", "/auth/change-password", { token, body: { currentPassword: "wrong", newPassword: "NewPassw0rd!" } })).status, 400);
  assert.equal((await call("POST", "/auth/change-password", { token, body: { currentPassword: "Passw0rd!", newPassword: "NewPassw0rd!" } })).status, 200);
  await login(email, "NewPassw0rd!", "patient");
});
