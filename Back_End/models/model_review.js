// ER: REVIEW (weak entity) — patient feedback
// Identifying relationship: a REVIEW only exists because of the PATIENT who wrote it.
// Relationship FOR : REVIEW (M) —— DOCTOR (1)
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    // review_id → _id (partial key; identified together with patient)
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "patients", required: true },
    doctor:  { type: mongoose.Schema.Types.ObjectId, ref: "doctors",  required: true },

    rating:  { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
    images:  { type: [String], default: [] },          // multivalued

    // users who marked the review as helpful; helpful_count is derived from it
    helpful_by: { type: [mongoose.Schema.Types.ObjectId], ref: "users", default: [] },
  },
  {
    versionKey: false,
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON:   { virtuals: true },
    toObject: { virtuals: true },
  }
);

// One review per patient per doctor (weak entity key: patient + doctor)
reviewSchema.index({ patient: 1, doctor: 1 }, { unique: true });

// Derived attribute: helpful_count
reviewSchema.virtual("helpful_count").get(function () {
  return (this.helpful_by || []).length;
});

module.exports = mongoose.model("reviews", reviewSchema);
