const CityModel = require("../models/model_city");
const ClinicModel = require("../models/model_clinic");

// ── GET /city ───────────────────────────────────────────
async function doList(req, resp) {
  try {
    const cities = await CityModel.find().sort({ state: 1, city_name: 1 }).lean();
    const counts = await ClinicModel.aggregate([{ $group: { _id: "$city", n: { $sum: 1 } } }]);
    const map = {};
    counts.forEach((c) => (map[String(c._id)] = c.n));
    resp.json({ status: true, docs: cities.map((c) => ({ ...c, clinicCount: map[String(c._id)] || 0 })) });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

// ── POST /city  (Admin) ─────────────────────────────────
async function doCreate(req, resp) {
  try {
    const { city_name, state } = req.body;
    if (!city_name || !state) return resp.status(400).json({ status: false, msg: "City name and state are required" });
    const doc = await CityModel.create({ city_name: city_name.trim(), state: state.trim() });
    resp.status(201).json({ status: true, msg: "City added", doc });
  } catch (err) {
    if (err.code === 11000) return resp.status(409).json({ status: false, msg: "This city already exists in that state" });
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── PUT /city/:id  (Admin) ──────────────────────────────
async function doUpdate(req, resp) {
  try {
    const { city_name, state } = req.body;
    const doc = await CityModel.findByIdAndUpdate(req.params.id, { $set: { city_name, state } }, { new: true, runValidators: true });
    if (!doc) return resp.status(404).json({ status: false, msg: "City not found" });
    // keep the copied city/state text inside clinic addresses in sync
    await ClinicModel.updateMany({ city: doc._id }, { $set: { "address.city": doc.city_name, "address.state": doc.state } });
    resp.json({ status: true, msg: "City updated", doc });
  } catch (err) {
    if (err.code === 11000) return resp.status(409).json({ status: false, msg: "This city already exists in that state" });
    resp.status(400).json({ status: false, msg: err.message });
  }
}

// ── DELETE /city/:id  (Admin) ───────────────────────────
async function doDelete(req, resp) {
  try {
    const used = await ClinicModel.countDocuments({ city: req.params.id });
    if (used > 0)
      return resp.status(409).json({ status: false, msg: `Cannot delete: ${used} clinic(s) are located in this city` });
    const doc = await CityModel.findByIdAndDelete(req.params.id);
    if (!doc) return resp.status(404).json({ status: false, msg: "City not found" });
    resp.json({ status: true, msg: "City deleted" });
  } catch (err) {
    resp.status(500).json({ status: false, msg: err.message });
  }
}

module.exports = { doList, doCreate, doUpdate, doDelete };
