import "dotenv/config";
import express from "express";
import cors from "cors";
import os from "node:os";
import fileUpload from "express-fileupload";
import { clerkMiddleware } from "@clerk/express";
import { allowedOrigins, authMode, clerkConfigured } from "./lib/config.js";
import { errorMiddleware, notFound } from "./middlewares/error.js";
import apiRouter from "./routes/index.js";

const app = express();

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: os.tmpdir(),
    limits: { fileSize: 5 * 1024 * 1024 },
    abortOnLimit: true,
  })
);

// Clerk (AUTH_MODE=clerk) reads the session from the `Authorization: Bearer <token>` header.
// In the default local mode our own JWT middleware (middlewares/auth.js) handles it instead.
if (authMode === "clerk") {
  if (clerkConfigured) app.use(clerkMiddleware());
  else console.warn("[auth] AUTH_MODE=clerk but CLERK_* keys are missing — protected routes will return 503.");
} else if (!process.env.JWT_SECRET) {
  console.warn("[auth] JWT_SECRET not set — using an insecure development secret. Set JWT_SECRET in backend/.env.");
}

app.get("/api/health", (req, res) => res.json({ ok: true, auth: authMode }));
app.use("/api/v1", apiRouter);

app.use(notFound);
app.use(errorMiddleware);

export default app;
