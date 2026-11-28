const mongoose = require("mongoose");

async function connectToMongoDB() {
  const url = process.env.MONGODB_URL || "mongodb://127.0.0.1:27017/local_healthcare_connect";
  try {
    await mongoose.connect(url);
    console.log("Connected to MongoDB");
  } catch (err) {
    console.log("MongoDB Error:", err.message);
  }
}

module.exports = { connectToMongoDB };
