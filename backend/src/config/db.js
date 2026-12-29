const mongoose = require("mongoose");

// Yeh function MongoDB se connection banata hai.
// Server start hone par sirf aik dafa chalta hai.
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (error) {
    console.log("MongoDB connection error:", error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
