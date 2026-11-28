// ER: PATIENT (sub-type of USER) — medical information
const mongoose = require("mongoose");

const emergencyContactSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    relation: { type: String, default: "", trim: true },
    phone:    { type: String, required: true, trim: true },
  },
  { _id: false }
);

const patientSchema = new mongoose.Schema(
  {
    // patient_id → _id ;  ISA link to USER (1 : 1)
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, unique: true },

    blood_group: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""],
      default: "",
    },
    medical_history:    { type: [String], default: [] },               // multivalued
    allergies:          { type: [String], default: [] },               // multivalued
    emergency_contacts: { type: [emergencyContactSchema], default: [] }, // multivalued
    insurance_details:  { type: String, default: "", trim: true },
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model("patients", patientSchema);
