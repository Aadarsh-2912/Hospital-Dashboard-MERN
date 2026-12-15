const looksReal = (value, prefix) =>
  Boolean(value) && value.startsWith(prefix) && !value.includes("placeholder") && !value.includes("xxxx");

export const clerkInstances = [
  {
    secretKey: process.env.CLERK_SECRET_KEY,
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
    portalRole: "PATIENT",
  },
  {
    secretKey: process.env.CLERK_SECRET_KEY_DOCTOR,
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY_DOCTOR,
    portalRole: "DOCTOR",
  },
  {
    secretKey: process.env.CLERK_SECRET_KEY_ADMIN,
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY_ADMIN,
    portalRole: "ADMIN",
  },
].filter((i) => looksReal(i.secretKey, "sk_") && looksReal(i.publishableKey, "pk_"));

export const clerkConfigured = clerkInstances.length > 0;

/**
 * "local"  -> email + password accounts stored in Postgres, JWT sessions (no third-party services).
 * "clerk"  -> Clerk handles sign-in; requires real CLERK_* keys.
 */
export const authMode = process.env.AUTH_MODE === "clerk" ? "clerk" : "local";
export const jwtSecret = process.env.JWT_SECRET || "dev-only-insecure-secret-change-me";
export const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "7d";

export const cloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET &&
    !process.env.CLOUDINARY_CLOUD_NAME.includes("your_")
);

// Comma separated list of emails that are promoted to ADMIN on first sign-in.
export const adminEmails = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.DASHBOARD_URL,
  process.env.DOCTOR_URL,
  "https://hospital-dashboard-mern.vercel.app",
  "https://hospital-dashboard-mern-e1dn.vercel.app",
  "https://hospital-dashboard-mern-dz3n.vercel.app",
  "http://localhost:5180",
  "http://localhost:5181",
  "http://localhost:5182",
]
  .filter(Boolean)
  .map((o) => o.replace(/\/$/, ""));
