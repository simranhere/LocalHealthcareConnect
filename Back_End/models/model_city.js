// ER: CITY — city information
const mongoose = require("mongoose");

const citySchema = new mongoose.Schema(
  {
    // city_id → _id
    city_name: { type: String, required: true, trim: true },
    state:     { type: String, required: true, trim: true },
  },
  { versionKey: false, timestamps: true }
);

// a city name is unique inside a state
citySchema.index({ city_name: 1, state: 1 }, { unique: true });

module.exports = mongoose.model("cities", citySchema);
