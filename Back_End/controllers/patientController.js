const PatientModel = require("../models/model_patient");
const ReviewModel = require("../models/model_review");

const cleanList = (v) =>
  (Array.isArray(v) ? v : String(v || "").split(","))
    .map((s) => String(s).trim())
    .filter(Boolean);

// ── GET /patient/profile ────────────────────────────────
async function doGetProfile(req, resp) {
  try {
    const doc = await PatientModel.findOne({ user: req.user._id });
    if (!doc) return resp.status(404).json({ status: false, msg: "Patient profile not found" });
    resp.json({ status: true, doc, user: req.user.toJSON() });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── PUT /patient/profile  (JSON) ────────────────────────
// body: { blood_group, medical_history[], allergies[], emergency_contacts[{name,relation,phone}], insurance_details }
async function doUpdateProfile(req, resp) {
  try {
    const b = req.body;
    const update = {};
    if (b.blood_group !== undefined) update.blood_group = b.blood_group;
    if (b.medical_history !== undefined) update.medical_history = cleanList(b.medical_history);
    if (b.allergies !== undefined) update.allergies = cleanList(b.allergies);
    if (b.insurance_details !== undefined) update.insurance_details = b.insurance_details;
    if (b.emergency_contacts !== undefined) {
      const list = Array.isArray(b.emergency_contacts) ? b.emergency_contacts : [];
      for (const c of list) {
        if (!c.name || !c.phone)
          return resp.status(400).json({ status: false, msg: "Each emergency contact needs a name and phone" });
        if (!/^\d{10}$/.test(String(c.phone).trim()))
          return resp.status(400).json({ status: false, msg: `Emergency contact phone for ${c.name} must be 10 digits` });
      }
      update.emergency_contacts = list;
    }

    const doc = await PatientModel.findOneAndUpdate(
      { user: req.user._id },
      { $set: update },
      { new: true, runValidators: true }
    );
    resp.json({ status: true, msg: "Medical profile updated", doc });
  } catch (err) {
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── GET /patient/stats ──────────────────────────────────
async function doGetStats(req, resp) {
  try {
    const patient = await PatientModel.findOne({ user: req.user._id });
    const reviews = await ReviewModel.find({ patient: patient._id });
    const helpful = reviews.reduce((s, r) => s + r.helpful_by.length, 0);
    const filled = [
      req.user.phone, req.user.gender, req.user.date_of_birth, req.user.address && req.user.address.city,
      patient.blood_group, patient.emergency_contacts.length, patient.insurance_details,
    ].filter(Boolean).length;
    resp.json({
      status: true,
      reviewsWritten: reviews.length,
      helpfulVotes: helpful,
      profileCompletion: Math.round((filled / 7) * 100),
    });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

module.exports = { doGetProfile, doUpdateProfile, doGetStats };
