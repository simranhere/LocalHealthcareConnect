// ER: CLINIC — clinic information and contact details
// Relationship LOCATED_IN : CLINIC (M) —— CITY (1), total participation of CLINIC
const mongoose = require("mongoose");

const clinicSchema = new mongoose.Schema(
  {
    // clinic_id → _id
    clinic_name: { type: String, required: true, trim: true },
    address: {                                       // composite attribute
      street:  { type: String, default: "", trim: true },
      city:    { type: String, default: "", trim: true },
      state:   { type: String, default: "", trim: true },
      pincode: { type: String, default: "", trim: true },
    },
    contact_no:  { type: String, required: true, trim: true },
    email:       { type: [String], default: [] },    // multivalued
    description: { type: String, default: "", trim: true },
    services:    { type: [String], default: [] },    // multivalued

    // LOCATED_IN (FK to CITY) — total participation → required
    city: { type: mongoose.Schema.Types.ObjectId, ref: "cities", required: true },

    created_by: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null },
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model("clinics", clinicSchema);
