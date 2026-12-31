const mongoose = require("mongoose");

// This function creates a connection to MongoDB.
// It runs only once when the server starts.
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
