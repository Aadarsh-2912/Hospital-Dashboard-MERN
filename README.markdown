# ZeeCare — Hospital management system

Three separate portals on one API:

| App                | Folder / script               | Dev URL                 | Who uses it |
| ------------------ | ----------------------------- | ----------------------- | ----------- |
| **Patient portal** | `frontend/`                   | http://localhost:5180   | Patients: public site, sign up, book / reschedule / cancel, profile |
| **Admin dashboard**| `admin-dashboard/`            | http://localhost:5181   | Hospital admins: appointments, doctors, patients, messages, admins |
| **Doctor portal**  | `doctor-portal/`              | http://localhost:5182   | Doctors: today's clinic, week, patients, visit notes, working hours |
| **API**            | `backend/`                    | http://localhost:4000   | Express + Prisma + Postgres |

All three front-ends are **fully independent apps** (own folder, own `package.json`, own build and deployment). Nothing links between them:
the patient and doctor sign-in pages never mention the admin dashboard, and an admin account used on any other portal gets the same
"Incorrect email or password" as a wrong password.

**Stack:** React 18 + Vite, Express 4, Prisma 6, PostgreSQL, JWT email/password auth (Clerk optional), Resend (email, optional), Cloudinary (photos, optional).

---

## Quick start (nothing to sign up for)

Requirements: **Node 20+** and npm. No Docker, no database install, no third-party accounts — the dev setup starts its own
local PostgreSQL (embedded, port 5439) and seeds demo data.

```powershell
# 1. install everything (root, backend, frontend, dashboard)
npm install
npm run install:all   # backend + frontend + admin-dashboard + doctor-portal

# 2. start database + API + all three portals together
npm run dev
```

On first start the API applies the migrations and seeds demo data automatically. Then open:

- Patient portal → http://localhost:5180
- Admin dashboard → http://localhost:5181
- Doctor portal → http://localhost:5182

Every sign-in page shows **one-click test accounts** (controlled by `VITE_DEMO_LOGINS=true`).
Stop everything with `Ctrl+C`. Data is kept in `backend/.pgdata`; delete that folder to start over.

> The `.env` files are already set up for local mode. If you cloned fresh, copy each `.env.example` to `.env`
> (`backend/`, `frontend/`, `admin-dashboard/`, `doctor-portal/`) and set `VITE_DEMO_LOGINS=true` in each front-end if you want the one-click accounts.

### Run the pieces separately

```powershell
npm run dev:db        # local Postgres on :5439
npm run dev:api       # migrate + seed-if-empty + API on :4000
npm run dev:patient   # patient portal  :5180
npm run dev:admin     # admin dashboard :5181
npm run dev:doctor    # doctor portal   :5182
```

### Other commands

```powershell
npm run db:seed                       # reset demo data (wipes appointments + messages, re-creates demo accounts)
npm test                              # 8 end-to-end API tests (API must be running and seeded)
npm run build                         # production builds: frontend/dist, doctor-portal/dist, admin-dashboard/dist
npm --prefix backend run admin:create -- you@example.com "StrongPassword1" "First" "Last"   # make a real admin
npm --prefix backend run db:studio    # browse the database
```

---

## Test logins

All demo accounts use the `zeecare.test` / `example.test` domains (they can't receive real mail).

| Portal | Email | Password |
| ------ | ----- | -------- |
| **Admin dashboard** (5181) | `admin@zeecare.test` | `Admin@123` |
| **Doctor portal** (5182) | `dr.okafor@zeecare.test` — Cardiology (works Mon–Sat, has today's clinic) | `Doctor@123` |
| | `dr.reyes@zeecare.test` — Orthopedics | `Doctor@123` |
| | `dr.natarajan@zeecare.test` — Pediatrics | `Doctor@123` |
| | `dr.lindqvist@zeecare.test` — Neurology | `Doctor@123` |
| | `dr.sato@zeecare.test` — Dermatology | `Doctor@123` |
| | `dr.haddad@zeecare.test` — ENT | `Doctor@123` |
| | `dr.iyer@zeecare.test` — Oncology | `Doctor@123` |
| | `dr.bennett@zeecare.test` — Radiology | `Doctor@123` |
| | `dr.marino@zeecare.test` — Physical Therapy | `Doctor@123` |
| **Patient portal** (5180) | `patient@zeecare.test` — Riya Sharma (has upcoming + past visits) | `Patient@123` |
| | `liam.carter@example.test`, `noor.hussain@example.test`, `mateo.alvarez@example.test`, `emma.nguyen@example.test`, `kabir.singh@example.test`, `chloe.dubois@example.test`, `arjun.patel@example.test`, `zara.khan@example.test`, `oliver.brooks@example.test` | `Patient@123` |

Seeded data: 1 admin, 9 doctors (one per department, 09:00–12:30 and 13:30–17:00), 10 patients, ~140 appointments
(past seen visits with clinical notes, today's clinic, pending/confirmed/declined/cancelled future bookings) and 5 contact messages.

### A 10-minute test script

1. **Patient** — sign in as `patient@zeecare.test` → *Home* shows the next visit and countdown → *Book* → pick a department,
   doctor, day, slot, confirm → *Appointments*: reschedule or cancel (allowed until 24h before) → *Profile*: edit saved details, change password.
   Also try **Create an account** to register a brand-new patient.
2. **Admin** — sign in as `admin@zeecare.test` → *Overview* charts → *Appointments*: the new request is **Pending**; confirm or decline it
   (table or drag-and-drop board) → *Doctors*: **Add doctor** (a temporary password is shown once), edit hours, reset a password →
   *Patients*, *Messages* (mark read / delete), *Admins* (grant admin by email).
3. **Doctor** — sign in as `dr.okafor@zeecare.test` → *Today*: open a visit, see the patient's earlier visits, write notes, **Mark as seen**
   → *Week* calendar → *Patients* (everyone you've treated, latest note) → *Working hours*: change your weekly schedule
   (new patient bookings follow it immediately).
4. Sign in as the doctor you just created from the admin dashboard, using the temporary password.

Emails (requested / confirmed / declined / cancelled / reminder) are printed in the **API console** unless you set `RESEND_API_KEY`.

---

## How it works

1. **Patient** signs up, picks department → doctor → day → open slot. Slots are locked in the database
   (unique `slotLock`), so two people can never book the same time.
2. **Admin** confirms or declines; the patient is emailed either way. A reminder email goes out 24h before confirmed visits.
3. Up to `CANCEL_CUTOFF_HOURS` before the visit the patient can cancel or reschedule (reschedule returns it to *Pending*).
4. **Doctor** sees only their own patients and appointments, records clinical notes, and edits their own working hours.

### Roles

| Role | How it is created | Can access |
| ---- | ----------------- | ---------- |
| Patient | Self sign-up on the patient portal (patient-only, never grants staff access) | Patient portal, own appointments |
| Doctor | Created by an admin (**Doctors → Add doctor**) with a login | Doctor portal, own schedule/patients/hours |
| Admin | Seed, `npm run admin:create`, or **Admins → Grant access** | Admin dashboard |

### Auth modes

- **`local` (default)** — email + password stored (bcrypt) in Postgres, 7-day JWT, per-portal login endpoint, login rate limiting.
  Admins can reset any password (temporary password shown once). No external service needed.
- **`clerk`** — hosted sign-in. Set `AUTH_MODE=clerk` + `CLERK_*` keys in `backend/.env` and `VITE_AUTH_MODE=clerk` +
  `VITE_CLERK_PUBLISHABLE_KEY` in both frontends. Doctors then sign in with the email an admin listed them under; admins come from `ADMIN_EMAILS`.

---

## Environment variables

### `backend/.env`

| Variable | Required | Notes |
| -------- | -------- | ----- |
| `AUTH_MODE` | no | `local` (default) or `clerk` |
| `JWT_SECRET` | **yes in production** | Long random string. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | no | Default `7d` |
| `DATABASE_URL`, `DIRECT_URL` | yes | Local: `postgresql://postgres:postgres@localhost:5439/hospital?schema=public` (both). Neon: pooled URL / direct URL |
| `FRONTEND_URL`, `DASHBOARD_URL`, `DOCTOR_URL` | prod | Allowed CORS origins (patient / admin / doctor). `FRONTEND_URL` is also used in email links |
| `HOSPITAL_TZ` | yes | IANA zone, e.g. `Asia/Kolkata` |
| `CANCEL_CUTOFF_HOURS`, `BOOKING_WINDOW_DAYS`, `MIN_LEAD_MINUTES` | no | Defaults 24 / 60 / 60 |
| `RESEND_API_KEY`, `EMAIL_FROM` | no | Without a key, emails are logged to the API console |
| `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` | no | Doctor photo uploads |
| `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `ADMIN_EMAILS` | clerk mode | |
| `DISABLE_REMINDERS` | no | `true` to turn the reminder job off |
| `PORT` | no | Default 4000 |

### `frontend/.env`, `doctor-portal/.env`, `admin-dashboard/.env`

| Variable | Notes |
| -------- | ----- |
| `VITE_API_URL` | `http://localhost:4000/api/v1` |
| `VITE_AUTH_MODE` | `local` (default) or `clerk` |
| `VITE_DEMO_LOGINS` | `true` shows the one-click test accounts — **set `false` in production** |
| `VITE_HOSPITAL_TZ` | Same as `HOSPITAL_TZ` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk mode only |

---

## Production deployment

1. **Database** — create a Neon (or any Postgres) database; put the URLs in `DATABASE_URL` / `DIRECT_URL`, then run
   `npm --prefix backend run db:deploy` to apply migrations.
2. **First admin** — `npm --prefix backend run admin:create -- you@hospital.com "StrongPassword1" "First" "Last"`.
   Do **not** run `db:seed` on production (it refuses to run on a non-local database unless `SEED_FORCE=true`, and it wipes appointments).
3. **API** — deploy `backend/` (`npm start`) with `AUTH_MODE`, a strong `JWT_SECRET`, `HOSPITAL_TZ`, and the three `*_URL` origins.
4. **Frontends** — build with the right API URL and `VITE_DEMO_LOGINS=false`:
   - patient portal: `cd frontend && npm run build` → serve `frontend/dist`
   - doctor portal: `cd doctor-portal && npm run build` → serve `doctor-portal/dist`
   - admin dashboard: `cd admin-dashboard && npm run build` → serve `admin-dashboard/dist` (put it on its own, ideally restricted, domain)
   Each is a static SPA (rewrite all paths to `index.html`; see each `vercel.json`) and its own Vercel/Netlify project.

## API

All routes are under `/api/v1`. Authenticated requests send `Authorization: Bearer <token>`.

| Method | Path | Access |
| ------ | ---- | ------ |
| POST | `/auth/register`, `/auth/login` | public (local mode; `login` accepts `portal: patient｜doctor｜admin`) |
| POST | `/auth/change-password` | signed in |
| GET | `/config`, `/departments`, `/doctors`, `/doctors/:id/slots?date=YYYY-MM-DD` | public |
| POST | `/messages` | public |
| GET / PATCH | `/me`, `/me/profile` | signed in |
| GET / POST | `/appointments/mine`, `/appointments` | patient |
| POST | `/appointments/:id/cancel`, `/appointments/:id/reschedule` | owner, before cut-off |
| GET | `/doctor/appointments?date=&days=`, `/doctor/patients`, `/doctor/appointments/:id/history` | doctor |
| PATCH | `/doctor/appointments/:id` (`seen`, `clinicalNotes`) | doctor |
| GET / PUT | `/doctors/:id/hours` | admin, or that doctor |
| GET | `/stats`, `/appointments`, `/patients`, `/admin/doctors`, `/messages`, `/admins` | admin |
| PATCH / DELETE | `/appointments/:id`, `/messages/:id` | admin |
| POST / DELETE | `/doctors` (multipart, optional `avatar`), `/doctors/:id` | admin |
| POST / DELETE | `/admins`, `/admins/:id` | admin |
| POST | `/users/:id/reset-password` | admin (local mode) |

`GET /api/health` → `{ ok, auth: "local" | "clerk" }`.

## Troubleshooting

- **A port is in use** — the portals use `--strictPort` so they never silently move to another port (which would break CORS).
  Free the port, or change it in the `dev` script **and** the matching `*_URL` values.
- **`EACCES` on database start** — some Windows machines reserve port ranges; set `LOCAL_DB_PORT` (and the port in `DATABASE_URL`/`DIRECT_URL`).
  5439 is used because 5433 is blocked on some systems.
- **Start from scratch** — stop everything, delete `backend/.pgdata`, run `npm run dev` again.
- **macOS / Linux with npm 11+** — if the embedded database fails to start, allow the package's install script:
  `npm --prefix backend rebuild embedded-postgres` (or approve it when npm asks).
- **Your original Neon + Clerk `.env` files** were saved as `backend/.env.neon-clerk.backup`, `frontend/.env.clerk.backup` and
  `dashboard/.env.clerk.backup` (that folder is now split into `admin-dashboard/` and `doctor-portal/`; copy the keys into both). To go back to them, copy them over the `.env` files and use `AUTH_MODE=clerk` / `VITE_AUTH_MODE=clerk`.
