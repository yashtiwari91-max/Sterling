import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { prisma } from "./prisma.js";
import { signToken, authMiddleware, type AuthedRequest } from "./lib/jwt.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = Number(process.env.PORT || 4000);

// CORS: allow the configured origin, or any in development.
const origin = process.env.CORS_ORIGIN;
app.use(cors({ origin: origin ? origin.split(",") : true, credentials: true }));
app.use(express.json({ limit: "8mb" }));

const norm = (s: string) => String(s || "").trim().toLowerCase();
const publicUser = (u: { id: string; email: string; createdAt: Date }) => ({
  id: u.id,
  email: u.email,
  createdAt: u.createdAt,
});

/* ---------- health ---------- */
app.get("/api/health", (_req, res) => res.json({ ok: true, service: "sterling", time: new Date().toISOString() }));

/* ---------- auth ---------- */
app.post("/api/auth/register", async (req, res) => {
  try {
    const email = norm(req.body?.email);
    const password = String(req.body?.password || "");
    if (!email || !email.includes("@")) return res.status(400).json({ error: "Enter a valid email address." });
    if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: "An account with that email already exists." });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { email, passwordHash } });
    const token = signToken(user.id);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not create your account." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = norm(req.body?.email);
    const password = String(req.body?.password || "");
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: "Email or password is incorrect." });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Email or password is incorrect." });
    const token = signToken(user.id);
    res.json({ token, user: publicUser(user) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not sign you in." });
  }
});

app.get("/api/auth/me", authMiddleware, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(404).json({ error: "Account not found." });
  res.json({ user: publicUser(user) });
});

/* ---------- finance document (read / sync) ---------- */
app.get("/api/data", authMiddleware, async (req: AuthedRequest, res) => {
  const doc = await prisma.financeDoc.findUnique({ where: { userId: req.userId } });
  if (!doc) return res.json({ data: null, updatedAt: null });
  let data: unknown = null;
  try { data = JSON.parse(doc.json); } catch { data = null; }
  res.json({ data, updatedAt: doc.updatedAt });
});

app.put("/api/data", authMiddleware, async (req: AuthedRequest, res) => {
  const data = req.body?.data;
  if (typeof data !== "object" || data === null) return res.status(400).json({ error: "Invalid data payload." });
  const json = JSON.stringify(data);
  const saved = await prisma.financeDoc.upsert({
    where: { userId: req.userId! },
    create: { userId: req.userId!, json },
    update: { json },
  });
  res.json({ ok: true, updatedAt: saved.updatedAt });
});

// Convenience export endpoint (same shape, for downloads/automation).
app.get("/api/data/export", authMiddleware, async (req: AuthedRequest, res) => {
  const doc = await prisma.financeDoc.findUnique({ where: { userId: req.userId } });
  res.setHeader("Content-Disposition", `attachment; filename="sterling-backup.json"`);
  res.setHeader("Content-Type", "application/json");
  res.send(doc?.json || "null");
});

// In production, serve the built web app from this same server, so the whole
// thing runs as a single service (no separate frontend host, no CORS setup).
// In local dev the web app runs on Vite (:5173) and this block is skipped
// because web/dist doesn't exist.
const webDist = path.resolve(__dirname, "../../web/dist");
if (fs.existsSync(path.join(webDist, "index.html"))) {
  app.use(express.static(webDist));
  app.get("*", (req, res) => {
    if (req.path.startsWith("/api")) return res.status(404).json({ error: "Not found." });
    res.sendFile(path.join(webDist, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Sterling API listening on http://localhost:${PORT}`);
});
