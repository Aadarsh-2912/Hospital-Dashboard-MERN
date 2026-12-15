<div align="center">

# ZeeCare Medical Institute

**Full-Stack Hospital Management Platform**

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express.js-Node-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Neon](https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=for-the-badge&logo=postgresql&logoColor=black)](https://neon.tech/)
[![Clerk](https://img.shields.io/badge/Clerk-Auth-6C47FF?style=for-the-badge&logo=clerk&logoColor=white)](https://clerk.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

A modern, multi-portal hospital management system featuring dedicated interfaces for **Patients**, **Doctors**, and **Administrators**, backed by a serverless Express API, Neon PostgreSQL, and Clerk authentication.

</div>

---

## Live Production Deployments

| Portal | Description | Live URL |
| :--- | :--- | :--- |
| **Patient Portal** | Appointment booking, medical history & profile | [hospital-dashboard-mern.vercel.app](https://hospital-dashboard-mern.vercel.app) |
| **Doctor Portal** | Daily schedule, consultations & patient queue | [hospital-dashboard-mern-e1dn.vercel.app](https://hospital-dashboard-mern-e1dn.vercel.app) |
| **Admin Dashboard** | Staff management, departments & analytics | [hospital-dashboard-mern-dz3n.vercel.app](https://hospital-dashboard-mern-dz3n.vercel.app) |
| **Backend API** | REST API (`/api/v1`) & Clerk/Prisma middleware | [hospital-dashboard-mern-self.vercel.app](https://hospital-dashboard-mern-self.vercel.app) |

---

## How to Access & Test

Each portal uses its own **Clerk** authentication instance (supporting **Google Sign-In** and **Email/Password** sign-up). Anyone can sign up and test all three portals directly:

1. **Patient Portal** — [hospital-dashboard-mern.vercel.app](https://hospital-dashboard-mern.vercel.app)
   - Click **Sign In** / **Sign Up** to create a patient account.
   - Browse departments, pick a doctor & available time slot, and book an appointment.
   - View, manage, or cancel upcoming appointments from your patient dashboard.
2. **Doctor Portal** — [hospital-dashboard-mern-e1dn.vercel.app](https://hospital-dashboard-mern-e1dn.vercel.app)
   - Sign up or sign in with any account (automatically granted `DOCTOR` access).
   - View incoming patient appointments and update consultation statuses.
3. **Admin Dashboard** — [hospital-dashboard-mern-dz3n.vercel.app](https://hospital-dashboard-mern-dz3n.vercel.app)
   - Sign up or sign in with any account (automatically granted `ADMIN` access).
   - Add new doctors, manage departments, view all appointments, and inspect patient messages.
4. **API Health Check** — [hospital-dashboard-mern-self.vercel.app/api/health](https://hospital-dashboard-mern-self.vercel.app/api/health)
   - Returns `{ "ok": true, "auth": "clerk" }` when the serverless backend is up.

---

## Key Features

### Patient Portal (`frontend`)
- **Seamless Authentication:** Clerk sign-in & sign-up with Google OAuth and email/password.
- **Smart Appointment Booking:** Real-time slot availability, department filtering, and doctor selection.
- **Patient Dashboard:** View upcoming/past appointments, manage profile, and track visit status.

### Doctor Portal (`doctor-portal`)
- **Consultation Queue:** View assigned patient appointments and update visit status.
- **Schedule Management:** Track daily slots and patient details in real time.

### Admin Dashboard (`admin-dashboard`)
- **Doctor & Staff Management:** Onboard new doctors, assign departments, and manage profiles.
- **Hospital Overview:** Monitor total appointments, active doctors, and incoming patient messages.

### Backend & Infrastructure (`backend`)
- **Serverless Express API:** Deployed on Vercel via `backend/api/index.js`.
- **Neon PostgreSQL + Prisma:** Type-safe database queries with connection pooling.
- **Role-Based Access Control:** Enforced across `PATIENT`, `DOCTOR`, and `ADMIN` roles.

---

## Screenshots

> Place your portal screenshots in `docs/screenshots/` to display them below.

| Patient Portal | Doctor Portal | Admin Dashboard |
| :---: | :---: | :---: |
| ![Patient Portal](docs/screenshots/patient-portal.png) | ![Doctor Portal](docs/screenshots/doctor-portal.png) | ![Admin Dashboard](docs/screenshots/admin-dashboard.png) |

---

## Repository Structure

```text
Hospital-Dashboard-MERN-main/
├── backend/            # Express API, Prisma schema & Vercel serverless entry
├── frontend/           # Patient-facing Vite + React application
├── doctor-portal/      # Doctor-facing Vite + React application
└── admin-dashboard/    # Admin-facing Vite + React application
```

---

## Environment Configuration

<details>
<summary><strong>Backend Environment Variables (<code>backend/.env</code>)</strong></summary>

```env
PORT=4000
NODE_ENV=production

AUTH_MODE=clerk
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

FRONTEND_URL=https://hospital-dashboard-mern.vercel.app
DOCTOR_URL=https://hospital-dashboard-mern-e1dn.vercel.app
DASHBOARD_URL=https://hospital-dashboard-mern-dz3n.vercel.app

HOSPITAL_TZ=Asia/Kolkata
```

</details>

<details>
<summary><strong>Frontend / Doctor / Admin Environment Variables (Vercel <code>Config</code>)</strong></summary>

```env
VITE_API_URL=https://hospital-dashboard-mern-self.vercel.app/api/v1
VITE_AUTH_MODE=clerk
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_HOSPITAL_TZ=Asia/Kolkata
```

</details>

---

## Local Development

Run each service in a separate terminal:

```powershell
# 1. Backend API
cd backend
npm install
npx prisma db push
npm run dev

# 2. Patient Portal (http://localhost:5173)
cd frontend
npm install
npm run dev

# 3. Doctor Portal (http://localhost:5182)
cd doctor-portal
npm install
npm run dev

# 4. Admin Dashboard (http://localhost:5181)
cd admin-dashboard
npm install
npm run dev
```
