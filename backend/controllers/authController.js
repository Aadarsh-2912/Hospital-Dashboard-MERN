import { rateLimit } from "express-rate-limit";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { prisma } from "../lib/prisma.js";
import { authMode } from "../lib/config.js";
import { assertPassword, checkPassword, hashPassword } from "../lib/password.js";
import { signToken } from "../lib/tokens.js";
import { publicUser } from "../lib/validate.js";
import { assertEmail, requireFields } from "../lib/validate.js";
import { HOSPITAL_TZ } from "../lib/slots.js";

/** Local auth only exists in AUTH_MODE=local. */
export const localAuthOnly = (req, res, next) =>
  authMode === "local" ? next() : next(new ErrorHandler("Password sign-in is disabled (AUTH_MODE=clerk).", 404));

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT || 50),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please wait a few minutes and try again." },
});

const PORTAL_ROLES = { patient: ["PATIENT"], doctor: ["DOCTOR"], admin: ["ADMIN"] };
const PORTAL_NAMES = { PATIENT: "the patient portal", DOCTOR: "the doctor portal" };


const session = async (user) => {
  const doctor = user.role === "DOCTOR" ? await prisma.doctor.findUnique({ where: { userId: user.id } }) : null;
  return { success: true, token: signToken(user), user: publicUser(user), doctor, timezone: HOSPITAL_TZ };
};

export const register = catchAsyncErrors(async (req, res) => {
  requireFields(req.body, ["firstName", "lastName", "email", "password"]);
  const email = String(req.body.email).trim().toLowerCase();
  assertEmail(email);
  assertPassword(req.body.password);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ErrorHandler("An account with this email already exists. Try signing in.", 409);

  const user = await prisma.user.create({
    data: {
      email,
      firstName: req.body.firstName.trim(),
      lastName: req.body.lastName.trim(),
      passwordHash: await hashPassword(req.body.password),
      // Self sign-up is patient-only (emails aren't verified, so it can never grant staff access).
      // Staff accounts are created by an administrator or by `npm run db:seed` / `npm run admin:create`.
      role: "PATIENT",
    },
  });
  res.status(201).json(await session(user));
});

export const login = catchAsyncErrors(async (req, res) => {
  requireFields(req.body, ["email", "password"]);
  const email = String(req.body.email).trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await checkPassword(String(req.body.password), user.passwordHash))) {
    throw new ErrorHandler("Incorrect email or password.", 401);
  }

  // Each portal only lets its own role in, with a pointer to the right place otherwise.
  const portal = String(req.body.portal || "").toLowerCase();
  if (portal && PORTAL_ROLES[portal] && !PORTAL_ROLES[portal].includes(user.role)) {
    // Admin accounts are never acknowledged on other portals (and vice versa): same message as a wrong password.
    if (user.role === "ADMIN" || portal === "admin") throw new ErrorHandler("Incorrect email or password.", 401);
    throw new ErrorHandler(`This account belongs to ${PORTAL_NAMES[user.role]}. Please sign in there instead.`, 403);
  }
  res.json(await session(user));
});

export const changePassword = catchAsyncErrors(async (req, res) => {
  requireFields(req.body, ["currentPassword", "newPassword"]);
  assertPassword(req.body.newPassword);
  if (!(await checkPassword(String(req.body.currentPassword), req.user.passwordHash))) {
    throw new ErrorHandler("Your current password is incorrect.", 400);
  }
  await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: await hashPassword(req.body.newPassword) } });
  res.json({ success: true, message: "Password updated." });
});
