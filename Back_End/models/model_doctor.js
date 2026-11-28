// ER: DOCTOR (sub-type of USER) — professional details
// Relationship WORKS_AT : DOCTOR (M) —— CLINIC (1), total participation of DOCTOR
const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    // doctor_id → _id ;  ISA link to USER (1 : 1)
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, unique: true },

    license_no:       { type: String, default: "", trim: true },
    years_experience: { type: Number, default: 0, min: 0, max: 70 },
    bio:              { type: String, default: "", trim: true, maxlength: 1500 },
    specializations:  { type: [String], default: [] },   // multivalued
    languages:        { type: [String], default: [] },   // multivalued
    consultation_fee: { type: Number, default: 0, min: 0 },
    verified:         { type: Boolean, default: false }, // set only by Admin

    // WORKS_AT (FK to CLINIC). Required once the doctor completes the profile.
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: "clinics", default: null },
  },
  { versionKey: false, timestamps: true }
);

// license_no must be unique when it is filled in
doctorSchema.index(
  { license_no: 1 },
  { unique: true, partialFilterExpression: { license_no: { $gt: "" } } }
);

module.exports = mongoose.model("doctors", doctorSchema);
