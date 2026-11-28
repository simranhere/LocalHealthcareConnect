const mongoose = require("mongoose");
const ReviewModel = require("../models/model_review");
const PatientModel = require("../models/model_patient");
const DoctorModel = require("../models/model_doctor");
const { saveFile, asArray } = require("../utils/upload");

const patientPopulate = { path: "patient", populate: { path: "user", select: "name profile_pic" } };

// ── GET /review/doctor/:doctorId?sort=newest|helpful|highest|lowest ─
async function doListForDoctor(req, resp) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.doctorId))
      return resp.status(400).json({ status: false, msg: "Invalid doctor id" });
    const sorts = {
      newest: { created_at: -1 },
      highest: { rating: -1, created_at: -1 },
      lowest: { rating: 1, created_at: -1 },
    };
    let docs = await ReviewModel.find({ doctor: req.params.doctorId })
      .sort(sorts[req.query.sort] || sorts.newest)
      .populate(patientPopulate);
    if (req.query.sort === "helpful") docs = docs.sort((a, b) => b.helpful_by.length - a.helpful_by.length);

    const total = docs.length;
    const avg = total ? docs.reduce((s, r) => s + r.rating, 0) / total : 0;
    resp.json({ status: true, docs, totalReviews: total, avgRating: Math.round(avg * 10) / 10 });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /review/mine  (Patient) ─────────────────────────
async function doListMine(req, resp) {
  try {
    const patient = await PatientModel.findOne({ user: req.user._id });
    const docs = await ReviewModel.find({ patient: patient._id })
      .sort({ created_at: -1 })
      .populate({ path: "doctor", populate: [{ path: "user", select: "name profile_pic" }, { path: "clinic", select: "clinic_name address" }] });
    resp.json({ status: true, docs });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── POST /review  (Patient, multipart) ──────────────────
// fields: doctor, rating, comment, images (0-3 files), keepImages (JSON array of existing urls)
// A patient has one review per doctor; posting again updates it.
async function doSave(req, resp) {
  try {
    const { doctor, comment } = req.body;
    const rating = parseInt(req.body.rating);

    if (!doctor || !mongoose.Types.ObjectId.isValid(doctor))
      return resp.status(400).json({ status: false, msg: "Doctor is required" });
    if (!(rating >= 1 && rating <= 5)) return resp.status(400).json({ status: false, msg: "Rating must be between 1 and 5" });
    if (!comment || String(comment).trim().length < 10)
      return resp.status(400).json({ status: false, msg: "Please write at least 10 characters" });

    const doc = await DoctorModel.findById(doctor);
    if (!doc) return resp.status(404).json({ status: false, msg: "Doctor not found" });

    const patient = await PatientModel.findOne({ user: req.user._id });
    if (!patient) return resp.status(403).json({ status: false, msg: "Only patients can review doctors" });

    let keep = [];
    try { keep = JSON.parse(req.body.keepImages || "[]"); } catch { keep = []; }
    const files = asArray(req.files && req.files.images);
    if (keep.length + files.length > 3) return resp.status(400).json({ status: false, msg: "Maximum 3 images per review" });
    const uploaded = [];
    for (const f of files) uploaded.push(await saveFile(f, "review"));

    const existing = await ReviewModel.findOne({ patient: patient._id, doctor: doc._id });
    let review;
    if (existing) {
      existing.rating = rating;
      existing.comment = comment;
      existing.images = [...keep.filter((u) => existing.images.includes(u)), ...uploaded];
      review = await existing.save();
    } else {
      review = await ReviewModel.create({ patient: patient._id, doctor: doc._id, rating, comment, images: uploaded });
    }
    await review.populate(patientPopulate);
    resp.status(existing ? 200 : 201).json({
      status: true,
      msg: existing ? "Your review was updated" : "Review published",
      doc: review,
    });
  } catch (err) {
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── POST /review/:id/helpful  (any logged-in user, toggles) ─
async function doToggleHelpful(req, resp) {
  try {
    const review = await ReviewModel.findById(req.params.id).populate("patient");
    if (!review) return resp.status(404).json({ status: false, msg: "Review not found" });
    if (review.patient && String(review.patient.user) === String(req.user._id))
      return resp.status(400).json({ status: false, msg: "You cannot mark your own review as helpful" });

    const uid = String(req.user._id);
    const has = review.helpful_by.some((u) => String(u) === uid);
    review.helpful_by = has ? review.helpful_by.filter((u) => String(u) !== uid) : [...review.helpful_by, req.user._id];
    await review.save();
    resp.json({ status: true, helpful: !has, helpful_count: review.helpful_by.length });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── DELETE /review/:id  (owner Patient or Admin) ────────
async function doDelete(req, resp) {
  try {
    const review = await ReviewModel.findById(req.params.id).populate("patient");
    if (!review) return resp.status(404).json({ status: false, msg: "Review not found" });
    const isOwner = review.patient && String(review.patient.user) === String(req.user._id);
    if (!isOwner && req.user.role !== "Admin")
      return resp.status(403).json({ status: false, msg: "You can delete only your own reviews" });
    await review.deleteOne();
    resp.json({ status: true, msg: "Review deleted" });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

module.exports = { doListForDoctor, doListMine, doSave, doToggleHelpful, doDelete };
