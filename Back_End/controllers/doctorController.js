const mongoose = require("mongoose");
const DoctorModel = require("../models/model_doctor");
const ClinicModel = require("../models/model_clinic");
const ReviewModel = require("../models/model_review");
const CityModel = require("../models/model_city");

const { ObjectId } = mongoose.Types;
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cleanList = (v) =>
  (Array.isArray(v) ? v : String(v || "").split(","))
    .map((s) => String(s).trim())
    .filter(Boolean);

// Pipeline stages that join DOCTOR → USER, CLINIC → CITY and REVIEW stats
function joinStages() {
  return [
    { $lookup: { from: "users", localField: "user", foreignField: "_id", as: "user" } },
    { $unwind: "$user" },
    { $match: { "user.status": true } },
    { $lookup: { from: "clinics", localField: "clinic", foreignField: "_id", as: "clinic" } },
    { $unwind: "$clinic" },                         // doctors must WORK_AT a clinic to be listed
    { $lookup: { from: "cities", localField: "clinic.city", foreignField: "_id", as: "clinic.city" } },
    { $unwind: "$clinic.city" },
    {
      $lookup: {
        from: "reviews",
        let: { d: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$doctor", "$$d"] } } },
          { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
        ],
        as: "stats",
      },
    },
    {
      $addFields: {
        avgRating: { $round: [{ $ifNull: [{ $arrayElemAt: ["$stats.avg", 0] }, 0] }, 1] },
        reviewCount: { $ifNull: [{ $arrayElemAt: ["$stats.count", 0] }, 0] },
      },
    },
    { $project: { stats: 0, "user.password": 0 } },
  ];
}

// ── GET /doctor/search ──────────────────────────────────
// query: q, city (city _id), specialization, language, verified ("true"), sort (rating|experience|fee_low|fee_high|newest), page, limit
async function doSearch(req, resp) {
  try {
    const { q, city, specialization, language, verified, sort } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 9));

    const pre = {};
    if (specialization) pre.specializations = new RegExp("^" + escapeRe(specialization) + "$", "i");
    if (language) pre.languages = new RegExp("^" + escapeRe(language) + "$", "i");
    if (verified === "true") pre.verified = true;

    const post = {};
    if (city && ObjectId.isValid(city)) post["clinic.city._id"] = new ObjectId(city);
    if (q && q.trim()) {
      const re = new RegExp(escapeRe(q.trim()), "i");
      post.$or = [{ "user.name": re }, { specializations: re }, { "clinic.clinic_name": re }];
    }

    const sorts = {
      rating: { avgRating: -1, reviewCount: -1 },
      experience: { years_experience: -1 },
      fee_low: { consultation_fee: 1 },
      fee_high: { consultation_fee: -1 },
      newest: { createdAt: -1 },
    };

    const [result] = await DoctorModel.aggregate([
      { $match: pre },
      ...joinStages(),
      { $match: post },
      { $sort: { ...(sorts[sort] || sorts.rating), _id: 1 } },
      {
        $facet: {
          docs: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          total: [{ $count: "n" }],
        },
      },
    ]);

    const total = result.total[0] ? result.total[0].n : 0;
    resp.json({ status: true, docs: result.docs, total, page, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /doctor/filters ─────────────────────────────────
async function doGetFilters(req, resp) {
  try {
    const [specializations, languages, cities] = await Promise.all([
      DoctorModel.distinct("specializations"),
      DoctorModel.distinct("languages"),
      CityModel.find().sort({ city_name: 1 }),
    ]);
    resp.json({
      status: true,
      specializations: specializations.filter(Boolean).sort(),
      languages: languages.filter(Boolean).sort(),
      cities,
    });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /doctor/details/:id ─────────────────────────────
async function doGetDetails(req, resp) {
  try {
    if (!ObjectId.isValid(req.params.id)) return resp.status(400).json({ status: false, msg: "Invalid doctor id" });
    const [doc] = await DoctorModel.aggregate([{ $match: { _id: new ObjectId(req.params.id) } }, ...joinStages()]);
    if (!doc) return resp.status(404).json({ status: false, msg: "Doctor not found" });

    // rating breakdown 5★..1★
    const breakdown = await ReviewModel.aggregate([
      { $match: { doctor: doc._id } },
      { $group: { _id: "$rating", n: { $sum: 1 } } },
    ]);
    const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    breakdown.forEach((b) => (dist[b._id] = b.n));

    // other doctors in the same clinic
    const colleagues = await DoctorModel.find({ clinic: doc.clinic._id, _id: { $ne: doc._id } })
      .populate("user", "name profile_pic status")
      .select("specializations user verified");

    resp.json({
      status: true,
      doc,
      ratingBreakdown: dist,
      colleagues: colleagues.filter((c) => c.user && c.user.status),
    });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /doctor/profile  (logged-in doctor) ─────────────
async function doGetMyProfile(req, resp) {
  try {
    const doc = await DoctorModel.findOne({ user: req.user._id }).populate({ path: "clinic", populate: { path: "city" } });
    if (!doc) return resp.status(404).json({ status: false, msg: "Doctor profile not found" });
    resp.json({ status: true, doc, user: req.user.toJSON() });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── PUT /doctor/profile  (JSON) ─────────────────────────
// body: { license_no, years_experience, bio, specializations[], languages[], consultation_fee, clinic }
async function doUpdateMyProfile(req, resp) {
  try {
    const b = req.body;
    const current = await DoctorModel.findOne({ user: req.user._id });
    if (!current) return resp.status(404).json({ status: false, msg: "Doctor profile not found" });

    const update = {};
    if (b.license_no !== undefined) {
      const lic = String(b.license_no).trim().toUpperCase();
      if (lic && !/^[A-Z0-9\-\/]{5,20}$/.test(lic))
        return resp.status(400).json({ status: false, msg: "License number must be 5-20 letters/digits" });
      update.license_no = lic;
      if (lic !== current.license_no) update.verified = false; // admin must re-verify
    }
    if (b.years_experience !== undefined) update.years_experience = Number(b.years_experience) || 0;
    if (b.bio !== undefined) update.bio = b.bio;
    if (b.specializations !== undefined) update.specializations = cleanList(b.specializations);
    if (b.languages !== undefined) update.languages = cleanList(b.languages);
    if (b.consultation_fee !== undefined) update.consultation_fee = Number(b.consultation_fee) || 0;

    if (b.clinic !== undefined) {
      // WORKS_AT has total participation → a doctor must always belong to a clinic
      if (!b.clinic || !ObjectId.isValid(b.clinic))
        return resp.status(400).json({ status: false, msg: "Please select the clinic you work at" });
      const clinic = await ClinicModel.findById(b.clinic);
      if (!clinic) return resp.status(400).json({ status: false, msg: "Selected clinic does not exist" });
      update.clinic = clinic._id;
    }

    const doc = await DoctorModel.findOneAndUpdate({ user: req.user._id }, { $set: update }, { new: true, runValidators: true })
      .populate({ path: "clinic", populate: { path: "city" } });
    resp.json({ status: true, msg: "Professional profile updated", doc });
  } catch (err) {
    if (err.code === 11000) return resp.status(409).json({ status: false, msg: "This license number is already registered" });
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── GET /doctor/stats  (logged-in doctor dashboard) ─────
async function doGetMyStats(req, resp) {
  try {
    const doctor = await DoctorModel.findOne({ user: req.user._id }).populate({ path: "clinic", populate: { path: "city" } });
    const reviews = await ReviewModel.find({ doctor: doctor._id })
      .sort({ created_at: -1 })
      .populate({ path: "patient", populate: { path: "user", select: "name profile_pic" } });

    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((r) => (dist[r.rating] += 1));

    const missing = [];
    if (!doctor.license_no) missing.push("License number");
    if (!doctor.specializations.length) missing.push("Specializations");
    if (!doctor.clinic) missing.push("Clinic");
    if (!doctor.bio) missing.push("Bio");
    if (!req.user.phone) missing.push("Phone");

    resp.json({
      status: true,
      doctor,
      avgRating: Math.round(avg * 10) / 10,
      totalReviews: reviews.length,
      ratingBreakdown: dist,
      helpfulVotes: reviews.reduce((s, r) => s + r.helpful_by.length, 0),
      recentReviews: reviews.slice(0, 5),
      missingFields: missing,
    });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

module.exports = { doSearch, doGetFilters, doGetDetails, doGetMyProfile, doUpdateMyProfile, doGetMyStats };
