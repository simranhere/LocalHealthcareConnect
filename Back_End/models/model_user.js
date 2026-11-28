// ER: USER (super-entity)  —  ISA  →  PATIENT | DOCTOR | ADMIN
// Common login details shared by every role live here.
const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
  {                                   // composite attribute: address
    street:  { type: String, default: "", trim: true },
    city:    { type: String, default: "", trim: true },
    state:   { type: String, default: "", trim: true },
    pincode: { type: String, default: "", trim: true, match: [/^$|^\d{6}$/, "Pincode must be 6 digits"] },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    // user_id → MongoDB _id
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },          // bcrypt hash
    phone:    { type: String, default: "", trim: true },
    gender:   { type: String, enum: ["Male", "Female", "Other", ""], default: "" },
    // composite attribute date_of_birth (day, month, year) stored as one Date
    date_of_birth: { type: Date, default: null },
    address:     { type: addressSchema, default: () => ({}) },
    profile_pic: { type: String, default: "" },

    // ISA discriminator: which sub-entity this user belongs to
    role:   { type: String, required: true, enum: ["Patient", "Doctor", "Admin"] },
    status: { type: Boolean, default: true },             // active / deactivated by admin
  },
  {
    versionKey: false,
    timestamps: true,
    toJSON:   { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Derived attribute: age (computed from date_of_birth, never stored)
userSchema.virtual("age").get(function () {
  if (!this.date_of_birth) return null;
  const dob = new Date(this.date_of_birth);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
});

// Never send the password hash to the client
userSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.id;
    return ret;
  },
});

module.exports = mongoose.model("users", userSchema);
