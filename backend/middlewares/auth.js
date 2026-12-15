import { createClerkClient, verifyToken as verifyClerkToken } from "@clerk/express";
import { prisma } from "../lib/prisma.js";
import { adminEmails, authMode, clerkConfigured, clerkInstances } from "../lib/config.js";
import { verifyToken } from "../lib/tokens.js";
import { catchAsyncErrors } from "./catchAsyncErrors.js";
import ErrorHandler from "./error.js";

const primaryEmail = (clerkUser) =>
  (
    clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
    clerkUser.emailAddresses[0]
  )?.emailAddress?.toLowerCase();

/** Links a user to the Doctor record with the same email (or creates one for DOCTOR sign-ups). */
export const linkDoctorAccount = async (user) => {
  if (user.role === "ADMIN") return user;
  const doctor = await prisma.doctor.findUnique({ where: { email: user.email } });
  if (doctor) {
    if (doctor.userId && doctor.userId !== user.id) return user;
    const [, updated] = await prisma.$transaction([
      prisma.doctor.update({ where: { id: doctor.id }, data: { userId: user.id } }),
      prisma.user.update({ where: { id: user.id }, data: { role: "DOCTOR" } }),
    ]);
    return updated;
  }
  if (user.role === "DOCTOR") {
    await prisma.doctor.create({
      data: {
        userId: user.id,
        firstName: user.firstName || "Doctor",
        lastName: user.lastName || "User",
        email: user.email,
        phone: user.phone || "0000000000",
        department: "General Medicine",
      },
    });
  }
  return user;
};

/**
 * Finds (or creates) the local User row for the signed-in Clerk user.
 * ADMIN when the email is in ADMIN_EMAILS or Clerk publicMetadata.role === "admin";
 * DOCTOR when a Doctor record has the same email; otherwise PATIENT.
 */
const syncUser = async (clerkId, client, portalRole = "PATIENT") => {
  const existing = await prisma.user.findUnique({ where: { clerkId } });
  if (existing) {
    let user = existing;
    if (portalRole !== "PATIENT" && existing.role !== portalRole && existing.role !== "ADMIN") {
      user = await prisma.user.update({ where: { id: existing.id }, data: { role: portalRole } });
    }
    return user.role === "DOCTOR" ? linkDoctorAccount(user) : user;
  }

  const clerkUser = await client.users.getUser(clerkId);
  const email = primaryEmail(clerkUser);
  if (!email) throw new ErrorHandler("Your account has no email address.", 400);

  const isAdmin = portalRole === "ADMIN" || adminEmails.includes(email) || clerkUser.publicMetadata?.role === "admin";
  const resolvedRole = isAdmin ? "ADMIN" : portalRole === "DOCTOR" ? "DOCTOR" : "PATIENT";

  const user = await prisma.user.upsert({
    where: { email },
    update: { clerkId, firstName: clerkUser.firstName, lastName: clerkUser.lastName, role: resolvedRole },
    create: {
      clerkId,
      email,
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      role: resolvedRole,
    },
  });
  return linkDoctorAccount(user);
};

/** Local mode: the Bearer token is our own JWT. */
const requireLocalUser = async (req) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new ErrorHandler("Please sign in to continue.", 401);
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ErrorHandler("Your session has expired. Please sign in again.", 401);
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) throw new ErrorHandler("Your session has expired. Please sign in again.", 401);
  return user;
};

export const requireUser = catchAsyncErrors(async (req, res, next) => {
  if (authMode === "local") {
    req.user = await requireLocalUser(req);
    return next();
  }
  if (!clerkConfigured) {
    return next(new ErrorHandler("Authentication is not configured on the server (CLERK_SECRET_KEY).", 503));
  }
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return next(new ErrorHandler("Please sign in to continue.", 401));

  for (const instance of clerkInstances) {
    try {
      const payload = await verifyClerkToken(token, { secretKey: instance.secretKey });
      if (payload?.sub) {
        const client = createClerkClient(instance);
        req.user = await syncUser(payload.sub, client, instance.portalRole);
        return next();
      }
    } catch {
      // Try next configured Clerk instance
    }
  }
  return next(new ErrorHandler("Please sign in to continue.", 401));
});

const requireRole = (...roles) => [
  requireUser,
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ErrorHandler("You don't have access to this.", 403));
    }
    next();
  },
];

export const requireAdmin = requireRole("ADMIN");

/** Signed-in doctor; attaches req.doctor. */
export const requireDoctor = [
  ...requireRole("DOCTOR"),
  catchAsyncErrors(async (req, res, next) => {
    req.doctor = await prisma.doctor.findUnique({ where: { userId: req.user.id } });
    if (!req.doctor) return next(new ErrorHandler("Your account isn't linked to a doctor profile.", 403));
    next();
  }),
];

/** Admin, or the doctor whose id is in req.params.id. */
export const requireAdminOrSelfDoctor = [
  ...requireRole("ADMIN", "DOCTOR"),
  catchAsyncErrors(async (req, res, next) => {
    if (req.user.role === "ADMIN") return next();
    const doctor = await prisma.doctor.findUnique({ where: { userId: req.user.id } });
    if (!doctor || doctor.id !== req.params.id) return next(new ErrorHandler("You can only manage your own hours.", 403));
    next();
  }),
];
