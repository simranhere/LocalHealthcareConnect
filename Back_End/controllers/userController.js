const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/model_user");
const PatientModel = require("../models/model_patient");
const DoctorModel = require("../models/model_doctor");
const AdminModel = require("../models/model_admin");
const sendEmail = require("../utils/sendEmail");
const { saveFile } = require("../utils/upload");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

function makeToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.SEC_KEY || "dev_secret_change_me",
    { expiresIn: "7d" }
  );
}

// Returns the sub-entity (Patient / Doctor / Admin) row for a user
async function findRoleProfile(user) {
  if (user.role === "Patient") return PatientModel.findOne({ user: user._id });
  if (user.role === "Doctor")
    return DoctorModel.findOne({ user: user._id }).populate({ path: "clinic", populate: { path: "city" } });
  if (user.role === "Admin") return AdminModel.findOne({ user: user._id });
  return null;
}

// ── POST /user/signup ───────────────────────────────────
// body: { name, email, password, phone, role: "Patient" | "Doctor" }
async function doSignup(req, resp) {
  try {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password || !role)
      return resp.status(400).json({ status: false, msg: "Name, email, password and role are required" });
    if (!EMAIL_RE.test(email)) return resp.status(400).json({ status: false, msg: "Invalid email address" });
    if (String(password).length < 8)
      return resp.status(400).json({ status: false, msg: "Password must be at least 8 characters" });
    if (phone && !PHONE_RE.test(phone))
      return resp.status(400).json({ status: false, msg: "Phone must be a valid 10-digit mobile number" });
    if (!["Patient", "Doctor"].includes(role))
      return resp.status(400).json({ status: false, msg: "You can sign up only as Patient or Doctor" });

    const exists = await UserModel.findOne({ email: email.toLowerCase().trim() });
    if (exists) return resp.status(409).json({ status: false, msg: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);
    const user = await UserModel.create({ name, email, password: hash, phone: phone || "", role });

    // ISA: create the matching sub-entity row
    try {
      if (role === "Patient") await PatientModel.create({ user: user._id });
      else await DoctorModel.create({ user: user._id });
    } catch (e) {
      await UserModel.deleteOne({ _id: user._id }); // keep data consistent
      throw e;
    }

    sendEmail(
      user.email,
      "Welcome to Local Healthcare Connect",
      `<h2>Hi ${user.name},</h2><p>Your ${role.toLowerCase()} account has been created. Connecting you to trusted local care.</p>`
    );

    const token = makeToken(user);
    resp.status(201).json({ status: true, msg: "Account created successfully", token, doc: user.toJSON() });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── POST /user/login ────────────────────────────────────
async function doLogin(req, resp) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return resp.status(400).json({ status: false, msg: "Email and password required" });

    const user = await UserModel.findOne({ email: String(email).toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return resp.status(401).json({ status: false, msg: "Invalid email or password" });
    if (!user.status)
      return resp.status(403).json({ status: false, msg: "Your account has been deactivated by the admin" });

    resp.json({ status: true, msg: "Login successful", token: makeToken(user), doc: user.toJSON() });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /user/me ────────────────────────────────────────
async function doGetMe(req, resp) {
  try {
    const profile = await findRoleProfile(req.user);
    resp.json({ status: true, doc: req.user.toJSON(), profile });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── PUT /user/account  (multipart or JSON) ─────────────
// fields: name, phone, gender, date_of_birth, street, city, state, pincode, profile_pic(file)
async function doUpdateAccount(req, resp) {
  try {
    const b = req.body;
    const update = {};
    if (b.name !== undefined) {
      if (!String(b.name).trim()) return resp.status(400).json({ status: false, msg: "Name cannot be empty" });
      update.name = b.name;
    }
    if (b.phone !== undefined) {
      if (b.phone && !PHONE_RE.test(b.phone))
        return resp.status(400).json({ status: false, msg: "Phone must be a valid 10-digit mobile number" });
      update.phone = b.phone;
    }
    if (b.gender !== undefined) update.gender = b.gender;
    if (b.date_of_birth !== undefined) {
      if (b.date_of_birth) {
        const d = new Date(b.date_of_birth);
        if (isNaN(d.getTime()) || d > new Date())
          return resp.status(400).json({ status: false, msg: "Invalid date of birth" });
        update.date_of_birth = d;
      } else update.date_of_birth = null;
    }
    ["street", "city", "state", "pincode"].forEach((k) => {
      if (b[k] !== undefined) update["address." + k] = b[k];
    });

    if (req.files && req.files.profile_pic) update.profile_pic = await saveFile(req.files.profile_pic, "profile");

    const user = await UserModel.findByIdAndUpdate(req.user._id, { $set: update }, { new: true, runValidators: true });
    resp.json({ status: true, msg: "Account updated", doc: user.toJSON() });
  } catch (err) {
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── PUT /user/change-password ───────────────────────────
async function doChangePassword(req, resp) {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 8)
      return resp.status(400).json({ status: false, msg: "New password must be at least 8 characters" });
    const user = await UserModel.findById(req.user._id);
    if (!(await bcrypt.compare(oldPassword || "", user.password)))
      return resp.status(400).json({ status: false, msg: "Current password is incorrect" });
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    resp.json({ status: true, msg: "Password changed" });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

module.exports = { doSignup, doLogin, doGetMe, doUpdateAccount, doChangePassword };
