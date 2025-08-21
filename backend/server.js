require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(cors({ origin: "*" }));
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const PORT = parseInt(process.env.PORT || "5001", 10);

// In-memory stores (replace with DB later)
const users = []; // { id, name, email, passwordHash, role: 'student'|'counsellor' }
const messages = []; // { id, fromUserId, toUserId, text, createdAt }
const appointments = []; // { id, studentId, counsellorId, timeISO, status }

let nextUserId = 1;
let nextMessageId = 1;
let nextAppointmentId = 1;

// Utility
function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Missing token" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (e) {
    return res.status(401).json({ message: "Invalid token" });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role)
      return res.status(403).json({ message: "Forbidden" });
    next();
  };
}

// Health
app.get("/api/health", (req, res) => res.json({ ok: true }));

// Auth
app.post("/api/auth/register", async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password || !role)
    return res.status(400).json({ message: "Missing fields" });
  if (!["student", "counsellor"].includes(role))
    return res.status(400).json({ message: "Invalid role" });
  if (users.find((u) => u.email === email))
    return res.status(409).json({ message: "Email already exists" });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = { id: nextUserId++, name, email, passwordHash, role };
  users.push(user);
  return res.json({ ok: true, user: { id: user.id, name, email, role } });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = users.find((u) => u.email === email);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ message: "Invalid credentials" });
  const token = generateToken(user);
  return res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

// Messaging (basic 1:1)
app.get("/api/messages/:otherUserId", authMiddleware, (req, res) => {
  const me = req.user.id;
  const other = parseInt(req.params.otherUserId, 10);
  const thread = messages.filter(
    (m) =>
      (m.fromUserId === me && m.toUserId === other) ||
      (m.fromUserId === other && m.toUserId === me)
  );
  res.json({ messages: thread });
});

app.post("/api/messages/:toUserId", authMiddleware, (req, res) => {
  const fromUserId = req.user.id;
  const toUserId = parseInt(req.params.toUserId, 10);
  const { text } = req.body || {};
  if (!text) return res.status(400).json({ message: "Missing text" });
  const msg = {
    id: nextMessageId++,
    fromUserId,
    toUserId,
    text,
    createdAt: new Date().toISOString(),
  };
  messages.push(msg);
  io.to(String(toUserId)).emit("message:new", msg);
  return res.json({ ok: true, message: msg });
});

// Appointments
app.post(
  "/api/appointments",
  authMiddleware,
  requireRole("student"),
  (req, res) => {
    const { counsellorId, timeISO } = req.body || {};
    if (!counsellorId || !timeISO)
      return res.status(400).json({ message: "Missing fields" });
    const appt = {
      id: nextAppointmentId++,
      studentId: req.user.id,
      counsellorId,
      timeISO,
      status: "requested",
    };
    appointments.push(appt);
    return res.json({ ok: true, appointment: appt });
  }
);

app.get("/api/appointments", authMiddleware, (req, res) => {
  const me = req.user.id;
  const role = req.user.role;
  const list =
    role === "student"
      ? appointments.filter((a) => a.studentId === me)
      : appointments.filter((a) => a.counsellorId === me);
  res.json({ appointments: list });
});

app.post(
  "/api/appointments/:id/status",
  authMiddleware,
  requireRole("counsellor"),
  (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body || {};
    const appt = appointments.find(
      (a) => a.id === id && a.counsellorId === req.user.id
    );
    if (!appt) return res.status(404).json({ message: "Not found" });
    if (!["accepted", "rejected", "completed"].includes(status))
      return res.status(400).json({ message: "Invalid status" });
    appt.status = status;
    res.json({ ok: true, appointment: appt });
  }
);

// Socket.IO
io.on("connection", (socket) => {
  // Clients should emit 'auth' with token to join their personal room
  socket.on("auth", (token) => {
    try {
      const user = jwt.verify(token, JWT_SECRET);
      socket.join(String(user.id));
      socket.emit("auth:ok", { id: user.id });
    } catch (e) {
      socket.emit("auth:error");
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
