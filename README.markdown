# ZeeCare Medical Institute : Hospital Management System

A full-stack hospital management platform with separate portals for **Patients**, **Doctors**, and **Admins**, powered by **React + Vite**, **Express + Node.js**, **Prisma + Neon PostgreSQL**, and **Clerk Authentication**, deployed on **Vercel**.

---

## Live Production URLs

| Service | URL |
| :--- | :--- |
| **Patient Portal (`frontend`)** | https://hospital-dashboard-mern.vercel.app |
| **Doctor Portal (`doctor-portal`)** | https://hospital-dashboard-mern-e1dn.vercel.app |
| **Admin Dashboard (`admin-dashboard`)** | https://hospital-dashboard-mern-dz3n.vercel.app |
| **Backend API (`backend`)** | https://hospital-dashboard-mern-self.vercel.app |

---

## Tech Stack

- **Frontend Portals:** React 18, Vite, React Router, Axios, Lucide React
- **Backend API:** Node.js, Express, Prisma ORM
- **Database:** Neon PostgreSQL (serverless Postgres)
- **Authentication:** Clerk (`@clerk/clerk-react` / `@clerk/react` + `@clerk/express`) with Google OAuth & Email/Password
- **Deployment:** Vercel (4 independent projects with auto-deploy from `main`)

---

## Project Structure

```text
Hospital-Dashboard-MERN-main/
├── backend/            # Express API + Prisma schema + Vercel serverless entry (api/index.js)
├── frontend/           # Patient portal (appointment booking, medical records, profile)
├── doctor-portal/      # Doctor portal (schedule, appointments, patient consultations)
└── admin-dashboard/    # Admin dashboard (doctors, staff, departments, analytics)
```

---

## Screenshots

> Add your portal screenshots to `docs/screenshots/` to display them here:

| Patient Portal | Doctor Portal | Admin Dashboard |
| :---: | :---: | :---: |
| ![Patient Portal](docs/screenshots/patient-portal.png) | ![Doctor Portal](docs/screenshots/doctor-portal.png) | ![Admin Dashboard](docs/screenshots/admin-dashboard.png) |

---

## Production Environment Variables (Vercel)

### Backend (`backend`)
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

### Frontend / Doctor Portal / Admin Dashboard
*(Set `VITE_*` variables as **Config** in Vercel)*
```env
VITE_API_URL=https://hospital-dashboard-mern-self.vercel.app/api/v1
VITE_AUTH_MODE=clerk
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_HOSPITAL_TZ=Asia/Kolkata
```

---

## Local Development

1. **Backend**
   ```powershell
   cd backend
   npm install
   npx prisma db push
   npm run dev
   ```
2. **Patient Portal**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. **Doctor Portal**
   ```powershell
   cd doctor-portal
   npm install
   npm run dev
   ```
4. **Admin Dashboard**
   ```powershell
   cd admin-dashboard
   npm install
   npm run dev
   ```
