// Seeds demo data: 1 admin, 9 doctors (one per department), 10 patients, ~90 appointments and some messages.
// Safe to re-run: demo accounts are upserted and demo appointments/messages are rebuilt.
//   npm run db:seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { DateTime } from "luxon";
import { PrismaClient } from "@prisma/client";

// The seed deletes all appointments and messages, so it only runs against a local database
// (or when you explicitly set SEED_FORCE=true).
const dbUrl = process.env.DATABASE_URL || "";
const isLocalDb = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(dbUrl);
if (!isLocalDb && process.env.SEED_FORCE !== "true") {
  console.error("Refusing to seed: DATABASE_URL is not a local database. This seed wipes appointments and messages.");
  console.error("If you really want to seed this database, run again with SEED_FORCE=true.");
  process.exit(1);
}

const prisma = new PrismaClient();
const TZ = process.env.HOSPITAL_TZ || "Asia/Kolkata";
const PASSWORDS = { admin: "Admin@123", doctor: "Doctor@123", patient: "Patient@123" };
const hash = {
  admin: await bcrypt.hash(PASSWORDS.admin, 10),
  doctor: await bcrypt.hash(PASSWORDS.doctor, 10),
  patient: await bcrypt.hash(PASSWORDS.patient, 10),
};

const ADMIN = { firstName: "Aarav", lastName: "Mehta", email: "admin@zeecare.test" };

const DOCTORS = [
  ["Amara", "Okafor", "Cardiology", "FEMALE", "okafor", "Interventional cardiologist focused on heart-failure care and preventive cardiology."],
  ["Daniel", "Reyes", "Orthopedics", "MALE", "reyes", "Sports-medicine and joint-replacement surgeon with 12 years of experience."],
  ["Priya", "Natarajan", "Pediatrics", "FEMALE", "natarajan", "Paediatrician caring for newborns through teenagers, with a special interest in asthma."],
  ["Tomas", "Lindqvist", "Neurology", "MALE", "lindqvist", "Neurologist treating migraine, epilepsy and movement disorders."],
  ["Hana", "Sato", "Dermatology", "FEMALE", "sato", "Medical and cosmetic dermatologist; eczema, acne and skin-cancer screening."],
  ["Yusuf", "Haddad", "ENT", "MALE", "haddad", "Ear, nose and throat specialist; sinus disease and hearing care."],
  ["Meera", "Iyer", "Oncology", "FEMALE", "iyer", "Medical oncologist coordinating multidisciplinary cancer care."],
  ["Lucas", "Bennett", "Radiology", "MALE", "bennett", "Diagnostic radiologist: MRI, CT and ultrasound reporting."],
  ["Sofia", "Marino", "Physical Therapy", "FEMALE", "marino", "Physiotherapist helping patients recover from injury and surgery."],
];

const PATIENTS = [
  ["Riya", "Sharma", "patient@zeecare.test", "FEMALE", "1992-04-18"],
  ["Liam", "Carter", "liam.carter@example.test", "MALE", "1985-09-02"],
  ["Noor", "Hussain", "noor.hussain@example.test", "FEMALE", "1978-12-30"],
  ["Mateo", "Alvarez", "mateo.alvarez@example.test", "MALE", "2001-06-11"],
  ["Emma", "Nguyen", "emma.nguyen@example.test", "FEMALE", "1996-02-25"],
  ["Kabir", "Singh", "kabir.singh@example.test", "MALE", "1969-08-14"],
  ["Chloe", "Dubois", "chloe.dubois@example.test", "FEMALE", "1989-11-07"],
  ["Arjun", "Patel", "arjun.patel@example.test", "MALE", "2015-03-22"],
  ["Zara", "Khan", "zara.khan@example.test", "FEMALE", "1983-05-29"],
  ["Oliver", "Brooks", "oliver.brooks@example.test", "MALE", "1957-01-16"],
];

const NOTES = [
  "Presenting with mild symptoms for two weeks. Examination unremarkable. Advised rest, fluids and review if no improvement.",
  "Follow-up visit. Condition improving on current plan. Continue medication; re-check in four weeks.",
  "Routine check-up. Vitals within normal range. Discussed diet and exercise; labs ordered.",
  "Reports intermittent discomfort. Ordered imaging and prescribed a short course of anti-inflammatories.",
  "Reviewed test results with patient — all clear. Reassured; no further treatment needed.",
];
const COMPLAINTS = ["Persistent headache", "Follow-up after treatment", "Annual check-up", "Pain in lower back", "Skin rash that won't clear", "Shortness of breath on stairs", "Second opinion on test results", "Sore throat for a week"];

const MESSAGES = [
  ["Sneha", "Rao", "sneha.rao@example.test", "+91 98765 43210", "Hello, do you accept international health insurance for cardiology consultations?", false],
  ["James", "Whitfield", "james.w@example.test", "+44 7700 900123", "I'd like to know the visiting hours for inpatients and whether children can visit.", false],
  ["Fatima", "Zahra", "fatima.z@example.test", "+971 50 123 4567", "Can I get a copy of my MRI report emailed to me? I was seen last month.", true],
  ["Rohan", "Das", "rohan.das@example.test", "+91 91234 56789", "Is there parking for patients, and is the building wheelchair accessible?", true],
  ["Alice", "Moreau", "alice.m@example.test", "+33 6 12 34 56 78", "Thank you to the pediatrics team — wonderful care for my son last week.", true],
];

const now = DateTime.now().setZone(TZ);
const today = now.startOf("day");
const nextWeekday = (d) => {
  let x = d;
  while (x.weekday > 5) x = x.plus({ days: 1 });
  return x;
};
const prevWeekday = (d) => {
  let x = d;
  while (x.weekday > 5) x = x.minus({ days: 1 });
  return x;
};

const reset = async () => {
  await prisma.appointment.deleteMany({});
  await prisma.message.deleteMany({});
};

const upsertUser = async (data, role) =>
  prisma.user.upsert({
    where: { email: data.email },
    update: { firstName: data.firstName, lastName: data.lastName, role, passwordHash: hash[role.toLowerCase()] },
    create: { ...data, role, passwordHash: hash[role.toLowerCase()] },
  });

await reset();

const admin = await upsertUser({ ...ADMIN, phone: "+91 90000 00001" }, "ADMIN");

const doctors = [];
for (const [i, [firstName, lastName, department, gender, slug, bio]] of DOCTORS.entries()) {
  const email = `dr.${slug}@zeecare.test`;
  const phone = `+91 90000 10${String(i + 10).padStart(3, "0")}`;
  const user = await upsertUser({ email, firstName, lastName, phone, gender }, "DOCTOR");
  const days = i === 0 ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]; // Dr. Okafor also works Saturdays
  const doctor = await prisma.doctor.upsert({
    where: { email },
    update: { firstName, lastName, department, gender, bio, phone, userId: user.id },
    create: { firstName, lastName, email, phone, department, gender, bio, slotMinutes: 20, userId: user.id },
  });
  await prisma.workingHours.deleteMany({ where: { doctorId: doctor.id } });
  await prisma.workingHours.createMany({
    data: days.flatMap((weekday) => [
      { doctorId: doctor.id, weekday, startMinute: 9 * 60, endMinute: 12 * 60 + 30 },
      { doctorId: doctor.id, weekday, startMinute: 13 * 60 + 30, endMinute: 17 * 60 },
    ]),
  });
  doctors.push(doctor);
}

const patients = [];
for (const [i, [firstName, lastName, email, gender, dob]] of PATIENTS.entries()) {
  patients.push(
    await upsertUser(
      {
        email, firstName, lastName, gender,
        dob: new Date(dob),
        phone: `+91 98000 0${String(i + 1).padStart(4, "0")}`,
        address: `${10 + i * 7} Lakeview Road, Bengaluru 5600${String(i + 10).padStart(2, "0")}`,
      },
      "PATIENT"
    )
  );
}

// Slot times: 09:00 + n*20 min in the morning block, 13:30 + n*20 min in the afternoon.
const slotTime = (day, n) => {
  const morning = n < 10;
  const minutes = morning ? 9 * 60 + n * 20 : 13 * 60 + 30 + (n - 10) * 20;
  return day.set({ hour: Math.floor(minutes / 60), minute: minutes % 60 });
};

const locks = new Set();
let created = 0;
const book = async ({ doctor, patient, day, slot, status, seen = false }) => {
  const start = slotTime(day, slot);
  const key = `${doctor.id}:${start.toUTC().toISO()}`;
  const active = status === "PENDING" || status === "ACCEPTED";
  if (active && locks.has(key)) return;
  if (active) locks.add(key);
  // Spread request dates over the last two weeks so the dashboard charts look lived-in.
  const spread = (created * 7 + slot * 3) % 13; // 0..12 days ago
  const requestedAt = start > now ? now.minus({ days: spread, hours: (created * 5) % 9 }) : start.minus({ days: 3 + (created % 8), hours: created % 6 });
  const createdAt = (requestedAt > now ? now.minus({ hours: 1 }) : requestedAt).toJSDate();
  await prisma.appointment.create({
    data: {
      patientId: patient.id,
      doctorId: doctor.id,
      firstName: patient.firstName,
      lastName: patient.lastName,
      email: patient.email,
      phone: patient.phone,
      dob: patient.dob,
      gender: patient.gender,
      address: patient.address,
      department: doctor.department,
      startsAt: start.toJSDate(),
      endsAt: start.plus({ minutes: doctor.slotMinutes }).toJSDate(),
      slotLock: active ? key : null,
      hasVisited: seen,
      notes: COMPLAINTS[(created + slot) % COMPLAINTS.length],
      status,
      seenAt: seen ? start.plus({ minutes: 15 }).toJSDate() : null,
      clinicalNotes: seen ? NOTES[created % NOTES.length] : null,
      createdAt,
      reminderSentAt: null,
    },
  });
  created++;
};

for (const [d, doctor] of doctors.entries()) {
  const pick = (k) => patients[(d + k) % patients.length];

  // Past, completed visits (spread over the last ~6 weeks so charts have a history)
  for (const [k, off] of [-38, -29, -21, -14, -9, -4].entries()) {
    await book({ doctor, patient: pick(k), day: prevWeekday(today.plus({ days: off })), slot: 2 + k * 2, status: "ACCEPTED", seen: true });
  }
  // Today: a short clinic list for the first five doctors
  if (d < 5 && today.weekday <= 5) {
    for (const [k, slot] of [1, 4, 11, 14].entries()) {
      const start = slotTime(today, slot);
      await book({ doctor, patient: pick(k + 6), day: today, slot, status: "ACCEPTED", seen: start < now.minus({ minutes: 30 }) });
    }
  }
  // Upcoming
  await book({ doctor, patient: pick(0), day: nextWeekday(today.plus({ days: 1 })), slot: 3, status: "ACCEPTED" });
  await book({ doctor, patient: pick(1), day: nextWeekday(today.plus({ days: 2 })), slot: 6, status: "PENDING" });
  await book({ doctor, patient: pick(2), day: nextWeekday(today.plus({ days: 3 })), slot: 12, status: "PENDING" });
  await book({ doctor, patient: pick(3), day: nextWeekday(today.plus({ days: 6 })), slot: 8, status: "ACCEPTED" });
  await book({ doctor, patient: pick(4), day: nextWeekday(today.plus({ days: 9 })), slot: 5, status: "PENDING" });
  // Declined / cancelled history
  await book({ doctor, patient: pick(5), day: nextWeekday(today.plus({ days: 4 })), slot: 9, status: "REJECTED" });
  await book({ doctor, patient: pick(7), day: nextWeekday(today.plus({ days: 5 })), slot: 7, status: "CANCELLED" });
}

// The demo patient (patient@zeecare.test) always has something to look at.
const demo = patients[0];
const demoDoc = doctors[0];
await book({ doctor: demoDoc, patient: demo, day: nextWeekday(today.plus({ days: 4 })), slot: 1, status: "ACCEPTED" });
await book({ doctor: doctors[2], patient: demo, day: nextWeekday(today.plus({ days: 8 })), slot: 13, status: "PENDING" });

for (const [i, [firstName, lastName, email, phone, message, read]] of MESSAGES.entries()) {
  await prisma.message.create({
    data: { firstName, lastName, email, phone, message, read, createdAt: now.minus({ days: i, hours: i * 3 }).toJSDate() },
  });
}

console.log(`Seeded: 1 admin, ${doctors.length} doctors, ${patients.length} patients, ${created} appointments, ${MESSAGES.length} messages.`);
console.log("\nTest logins (password in brackets):");
console.log(`  Admin   ${ADMIN.email}  [${PASSWORDS.admin}]`);
console.log(`  Doctor  dr.okafor@zeecare.test (and dr.reyes, dr.natarajan, …)  [${PASSWORDS.doctor}]`);
console.log(`  Patient patient@zeecare.test  [${PASSWORDS.patient}]`);
await prisma.$disconnect();
