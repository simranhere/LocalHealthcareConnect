const UserModel = require("../models/model_user");
const PatientModel = require("../models/model_patient");
const DoctorModel = require("../models/model_doctor");
const AdminModel = require("../models/model_admin");
const ClinicModel = require("../models/model_clinic");
const CityModel = require("../models/model_city");
const ReviewModel = require("../models/model_review");

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ── GET /admin/stats ────────────────────────────────────
async function doStats(req, resp) {
  try {
    const [patients, doctors, verified, admins, clinics, cities, reviews, inactive, avg, topCities] = await Promise.all([
      UserModel.countDocuments({ role: "Patient" }),
      UserModel.countDocuments({ role: "Doctor" }),
      DoctorModel.countDocuments({ verified: true }),
      UserModel.countDocuments({ role: "Admin" }),
      ClinicModel.countDocuments(),
      CityModel.countDocuments(),
      ReviewModel.countDocuments(),
      UserModel.countDocuments({ status: false }),
      ReviewModel.aggregate([{ $group: { _id: null, a: { $avg: "$rating" } } }]),
      ClinicModel.aggregate([
        { $group: { _id: "$city", clinics: { $sum: 1 } } },
        { $lookup: { from: "cities", localField: "_id", foreignField: "_id", as: "c" } },
        { $unwind: "$c" },
        { $project: { _id: 0, city: "$c.city_name", clinics: 1 } },
        { $sort: { clinics: -1 } },
        { $limit: 5 },
      ]),
    ]);
    resp.json({
      status: true,
      patients, doctors, verifiedDoctors: verified, pendingDoctors: doctors - verified, admins,
      clinics, cities, reviews, inactiveUsers: inactive,
      avgRating: avg[0] ? Math.round(avg[0].a * 10) / 10 : 0,
      topCities,
    });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /admin/users?role=&q= ───────────────────────────
async function doListUsers(req, resp) {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.q) {
      const re = new RegExp(escapeRe(req.query.q), "i");
      filter.$or = [{ name: re }, { email: re }, { phone: re }];
    }
    const docs = await UserModel.find(filter).select("-password").sort({ createdAt: -1 });
    resp.json({ status: true, docs });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── PATCH /admin/users/:id/status  { status: true|false } ─
async function doSetUserStatus(req, resp) {
  try {
    if (String(req.params.id) === String(req.user._id))
      return resp.status(400).json({ status: false, msg: "You cannot deactivate your own account" });
    const doc = await UserModel.findByIdAndUpdate(
      req.params.id,
      { $set: { status: Boolean(req.body.status) } },
      { new: true }
    ).select("-password");
    if (!doc) return resp.status(404).json({ status: false, msg: "User not found" });
    resp.json({ status: true, msg: doc.status ? "User activated" : "User deactivated", doc });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── DELETE /admin/users/:id  (cascades to sub-entity + reviews) ─
async function doDeleteUser(req, resp) {
  try {
    if (String(req.params.id) === String(req.user._id))
      return resp.status(400).json({ status: false, msg: "You cannot delete your own account" });
    const user = await UserModel.findById(req.params.id);
    if (!user) return resp.status(404).json({ status: false, msg: "User not found" });

    if (user.role === "Patient") {
      const p = await PatientModel.findOneAndDelete({ user: user._id });
      if (p) await ReviewModel.deleteMany({ patient: p._id });   // weak entity dies with its owner
    } else if (user.role === "Doctor") {
      const d = await DoctorModel.findOneAndDelete({ user: user._id });
      if (d) await ReviewModel.deleteMany({ doctor: d._id });
    } else if (user.role === "Admin") {
      await AdminModel.deleteOne({ user: user._id });
    }
    await ReviewModel.updateMany({ helpful_by: user._id }, { $pull: { helpful_by: user._id } });
    await user.deleteOne();
    resp.json({ status: true, msg: "User and related data deleted" });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /admin/doctors?verified=true|false ──────────────
async function doListDoctors(req, resp) {
  try {
    const filter = {};
    if (req.query.verified === "true") filter.verified = true;
    if (req.query.verified === "false") filter.verified = false;
    const docs = await DoctorModel.find(filter)
      .populate("user", "-password")
      .populate({ path: "clinic", populate: { path: "city" } })
      .sort({ createdAt: -1 });
    resp.json({ status: true, docs });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── PATCH /admin/doctors/:id/verify  { verified: true|false } ─
async function doVerifyDoctor(req, resp) {
  try {
    const verified = Boolean(req.body.verified);
    const doctor = await DoctorModel.findById(req.params.id);
    if (!doctor) return resp.status(404).json({ status: false, msg: "Doctor not found" });
    if (verified && (!doctor.license_no || !doctor.clinic))
      return resp.status(400).json({ status: false, msg: "Doctor must add a license number and clinic before verification" });
    doctor.verified = verified;
    await doctor.save();
    resp.json({ status: true, msg: verified ? "Doctor verified" : "Verification removed", doc: doctor });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /admin/reviews ──────────────────────────────────
async function doListReviews(req, resp) {
  try {
    const filter = {};
    if (req.query.maxRating) filter.rating = { $lte: Number(req.query.maxRating) };
    const docs = await ReviewModel.find(filter)
      .sort({ created_at: -1 })
      .limit(200)
      .populate({ path: "patient", populate: { path: "user", select: "name email" } })
      .populate({ path: "doctor", populate: { path: "user", select: "name" } });
    resp.json({ status: true, docs });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /admin/profile  /  PUT /admin/profile ──────────
async function doGetProfile(req, resp) {
  const doc = await AdminModel.findOne({ user: req.user._id });
  resp.json({ status: true, doc, user: req.user.toJSON(), allPermissions: AdminModel.PERMISSIONS });
}

module.exports = {
  doStats, doListUsers, doSetUserStatus, doDeleteUser,
  doListDoctors, doVerifyDoctor, doListReviews, doGetProfile,
};
