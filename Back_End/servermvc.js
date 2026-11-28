// ─────────────────────────────────────────────────────────
//  Local Healthcare Connect Platform — Backend (MVC)
//  Express + MongoDB (Mongoose) + JWT
// ─────────────────────────────────────────────────────────
const path = require("path");
const express = require("express");
const fileuploader = require("express-fileupload");
const cors = require("cors");
if (process.env.NODE_ENV !== "production") require("dotenv").config();

const { connectToMongoDB } = require("./config/dbconnect");

const userRouter    = require("./routers/UserRouter");
const patientRouter = require("./routers/PatientRouter");
const doctorRouter  = require("./routers/DoctorRouter");
const clinicRouter  = require("./routers/ClinicRouter");
const cityRouter    = require("./routers/CityRouter");
const reviewRouter  = require("./routers/ReviewRouter");
const adminRouter   = require("./routers/AdminRouter");

const app = express();

// ── Core Middleware ─────────────────────────────────────
const allowed = (process.env.CLIENT_URL || "http://localhost:5173,http://localhost:3000")
  .split(",")
  .map((s) => s.trim());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowed.includes(origin) || allowed.includes("*")),
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(
  fileuploader({
    useTempFiles: true,
    tempFileDir: "/tmp/",
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB per image
    abortOnLimit: true,
  })
);

// local image storage (used when Cloudinary keys are not set)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── Database ────────────────────────────────────────────
connectToMongoDB();

// ── Routes ──────────────────────────────────────────────
app.use("/user",    userRouter);     // signup, login, account (USER)
app.use("/patient", patientRouter);  // PATIENT medical profile
app.use("/doctor",  doctorRouter);   // DOCTOR profile + search
app.use("/clinic",  clinicRouter);   // CLINIC  (WORKS_AT target)
app.use("/city",    cityRouter);     // CITY    (LOCATED_IN target)
app.use("/review",  reviewRouter);   // REVIEW  (weak entity)
app.use("/admin",   adminRouter);    // ADMIN panel

app.get("/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));
app.get("/", (req, res) => res.send("Local Healthcare Connect API is running"));

// ── 404 + error handlers ───────────────────────────────
app.use((req, res) => res.status(404).json({ status: false, msg: "Invalid URL" }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ status: false, msg: err.message || "Server error" });
});

// Run locally with `npm start`; on Vercel the exported app is used instead.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

module.exports = app;
