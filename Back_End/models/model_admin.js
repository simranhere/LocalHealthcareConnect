// ER: ADMIN (sub-type of USER) — administrative access
const mongoose = require("mongoose");

const PERMISSIONS = ["manage_users", "verify_doctors", "manage_clinics", "manage_cities", "moderate_reviews"];

const adminSchema = new mongoose.Schema(
  {
    // admin_id → _id ;  ISA link to USER (1 : 1)
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, unique: true },
    role: { type: String, default: "Super Admin", trim: true },
    permissions: {
      type: [{ type: String, enum: PERMISSIONS }],
      default: PERMISSIONS,
    },
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model("admins", adminSchema);
module.exports.PERMISSIONS = PERMISSIONS;
