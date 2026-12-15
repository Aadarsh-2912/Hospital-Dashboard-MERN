import express from "express";
import { requireAdmin, requireAdminOrSelfDoctor, requireDoctor, requireUser } from "../middlewares/auth.js";
import {
  cancelMyAppointment,
  createAppointment,
  deleteAppointment,
  getAllAppointments,
  getDoctorDay,
  getDoctorPatients,
  getMyAppointments,
  getPatientHistory,
  rescheduleMyAppointment,
  updateAppointment,
  updateDoctorAppointment,
} from "../controllers/appointmentController.js";
import {
  createDoctor,
  deleteDoctor,
  getHours,
  getSlots,
  listDoctors,
  listDoctorsAdmin,
  resetDoctorLogin,
  setHours,
} from "../controllers/doctorController.js";
import { deleteMessage, listMessages, sendMessage, updateMessage } from "../controllers/messageController.js";
import {
  getMe,
  getStats,
  grantAdmin,
  listAdmins,
  listPatients,
  resetUserPassword,
  revokeAdmin,
  updateProfile,
} from "../controllers/userController.js";
import { authLimiter, changePassword, localAuthOnly, login, register } from "../controllers/authController.js";
import { DEPARTMENTS } from "../lib/validate.js";
import { HOSPITAL_TZ } from "../lib/slots.js";

const router = express.Router();

// Public
router.get("/config", (req, res) => res.json({ success: true, timezone: HOSPITAL_TZ, departments: DEPARTMENTS }));
router.get("/departments", (req, res) => res.json({ success: true, departments: DEPARTMENTS }));
router.get("/doctors", listDoctors);
router.get("/doctors/:id/slots", getSlots);
router.post("/messages", sendMessage);

// Email + password accounts (AUTH_MODE=local)
router.post("/auth/register", localAuthOnly, authLimiter, register);
router.post("/auth/login", localAuthOnly, authLimiter, login);
router.post("/auth/change-password", localAuthOnly, requireUser, changePassword);

// Any signed-in user
router.get("/me", requireUser, getMe);
router.patch("/me/profile", requireUser, updateProfile);
router.get("/appointments/mine", requireUser, getMyAppointments);
router.post("/appointments", requireUser, createAppointment);
router.post("/appointments/:id/cancel", requireUser, cancelMyAppointment);
router.post("/appointments/:id/reschedule", requireUser, rescheduleMyAppointment);

// Doctor portal
router.get("/doctor/appointments", requireDoctor, getDoctorDay);
router.patch("/doctor/appointments/:id", requireDoctor, updateDoctorAppointment);
router.get("/doctor/patients", requireDoctor, getDoctorPatients);
router.get("/doctor/appointments/:id/history", requireDoctor, getPatientHistory);

// Working hours (admin, or the doctor themselves)
router.get("/doctors/:id/hours", requireAdminOrSelfDoctor, getHours);
router.put("/doctors/:id/hours", requireAdminOrSelfDoctor, setHours);

// Admin dashboard
router.get("/stats", requireAdmin, getStats);
router.get("/admin/doctors", requireAdmin, listDoctorsAdmin);
router.get("/appointments", requireAdmin, getAllAppointments);
router.patch("/appointments/:id", requireAdmin, updateAppointment);
router.delete("/appointments/:id", requireAdmin, deleteAppointment);
router.post("/doctors", requireAdmin, createDoctor);
router.delete("/doctors/:id", requireAdmin, deleteDoctor);
router.post("/doctors/:id/reset-login", requireAdmin, resetDoctorLogin);
router.get("/messages", requireAdmin, listMessages);
router.patch("/messages/:id", requireAdmin, updateMessage);
router.delete("/messages/:id", requireAdmin, deleteMessage);
router.get("/patients", requireAdmin, listPatients);
router.post("/users/:id/reset-password", requireAdmin, resetUserPassword);
router.get("/admins", requireAdmin, listAdmins);
router.post("/admins", requireAdmin, grantAdmin);
router.delete("/admins/:id", requireAdmin, revokeAdmin);

export default router;
