const mongoose = require("mongoose");
const ClinicModel = require("../models/model_clinic");
const CityModel = require("../models/model_city");
const DoctorModel = require("../models/model_doctor");

const cleanList = (v) =>
  (Array.isArray(v) ? v : String(v || "").split(","))
    .map((s) => String(s).trim())
    .filter(Boolean);

async function buildClinicData(b) {
  if (!b.clinic_name || !String(b.clinic_name).trim())
    return { error: "Clinic name is required" };
  if (!b.contact_no || !/^\d{10,11}$/.test(String(b.contact_no).trim()))
    return { error: "Contact number must be 10-11 digits" };
  if (!b.city || !mongoose.Types.ObjectId.isValid(b.city)) return { error: "Please select a city" };

  const city = await CityModel.findById(b.city);
  if (!city) return { error: "Selected city does not exist" };

  const emails = cleanList(b.email);
  const bad = emails.find((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e));
  if (bad) return { error: "Invalid email: " + bad };

  if (b.pincode && !/^\d{6}$/.test(String(b.pincode).trim())) return { error: "Pincode must be 6 digits" };

  return {
    data: {
      clinic_name: String(b.clinic_name).trim(),
      contact_no: String(b.contact_no).trim(),
      email: emails,
      description: b.description || "",
      services: cleanList(b.services),
      city: city._id,
      address: {
        street: b.street || "",
        pincode: b.pincode || "",
        city: city.city_name,   // copied from CITY for display
        state: city.state,
      },
    },
  };
}

// ── GET /clinic?city=<id>&q= ────────────────────────────
async function doList(req, resp) {
  try {
    const filter = {};
    if (req.query.city && mongoose.Types.ObjectId.isValid(req.query.city)) filter.city = req.query.city;
    if (req.query.q) filter.clinic_name = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const docs = await ClinicModel.find(filter).populate("city").sort({ clinic_name: 1 }).lean();

    const counts = await DoctorModel.aggregate([{ $group: { _id: "$clinic", n: { $sum: 1 } } }]);
    const map = {};
    counts.forEach((c) => (map[String(c._id)] = c.n));
    resp.json({ status: true, docs: docs.map((d) => ({ ...d, doctorCount: map[String(d._id)] || 0 })) });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── GET /clinic/:id ─────────────────────────────────────
async function doGet(req, resp) {
  try {
    const doc = await ClinicModel.findById(req.params.id).populate("city");
    if (!doc) return resp.status(404).json({ status: false, msg: "Clinic not found" });
    const doctors = await DoctorModel.find({ clinic: doc._id })
      .populate("user", "name profile_pic status")
      .select("user specializations verified years_experience consultation_fee");
    resp.json({ status: true, doc, doctors: doctors.filter((d) => d.user && d.user.status) });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── POST /clinic  (Admin or Doctor) ─────────────────────
async function doCreate(req, resp) {
  try {
    const { data, error } = await buildClinicData(req.body);
    if (error) return resp.status(400).json({ status: false, msg: error });
    data.created_by = req.user._id;
    const doc = await ClinicModel.create(data);
    await doc.populate("city");
    resp.status(201).json({ status: true, msg: "Clinic added", doc });
  } catch (err) {
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── PUT /clinic/:id  (Admin, or the Doctor who created it) ─
async function doUpdate(req, resp) {
  try {
    const clinic = await ClinicModel.findById(req.params.id);
    if (!clinic) return resp.status(404).json({ status: false, msg: "Clinic not found" });
    if (req.user.role !== "Admin" && String(clinic.created_by) !== String(req.user._id))
      return resp.status(403).json({ status: false, msg: "Only the admin or the doctor who added this clinic can edit it" });

    const cur = clinic.toObject();
    const { data, error } = await buildClinicData({ ...cur, ...(cur.address || {}), city: String(cur.city), ...req.body });
    if (error) return resp.status(400).json({ status: false, msg: error });
    Object.assign(clinic, data);
    await clinic.save();
    await clinic.populate("city");
    resp.json({ status: true, msg: "Clinic updated", doc: clinic });
  } catch (err) {
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── DELETE /clinic/:id  (Admin) ─────────────────────────
async function doDelete(req, resp) {
  try {
    const n = await DoctorModel.countDocuments({ clinic: req.params.id });
    if (n > 0)
      return resp.status(409).json({ status: false, msg: `Cannot delete: ${n} doctor(s) work at this clinic. Move them first.` });
    const doc = await ClinicModel.findByIdAndDelete(req.params.id);
    if (!doc) return resp.status(404).json({ status: false, msg: "Clinic not found" });
    resp.json({ status: true, msg: "Clinic deleted" });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

module.exports = { doList, doGet, doCreate, doUpdate, doDelete };
