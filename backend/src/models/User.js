const mongoose = require("mongoose");

// Yeh schema batata hai ke database mein aik user ka data kaisa dikhega.
// Jo cheezain abhi use nahi ho rahi (followers, bio waghera),
// woh aane wale features ke liye pehle se rakhi hain.
const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },

    // Profile wali cheezain
    profilePic: { type: String, default: "" },
    bio: { type: String, default: "" },
    website: { type: String, default: "" },
    isPrivate: { type: Boolean, default: false },

    // Follow / unfollow ke liye: in lists mein doosre users ki IDs hongi
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Private account par aayi hui follow requests (accept/delete ke liye)
    followRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Save ki hui posts ki IDs
    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],

    // Forgot password ke liye: database mein asal token nahi, sirf uska hash
    // save hota hai, taake database leak ho jaye to bhi koi reset link na bana sake.
    resetPasswordToken: { type: String, default: "" },
    resetPasswordExpire: { type: Date, default: null },
    // Rate limit ke liye: aakhri reset request kab aayi thi
    // (aik user 5 minute mein dobara request nahi kar sakta).
    lastResetRequest: { type: Date, default: null },

    // Admin dashboard ke liye
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Model ka matlab hai: is schema se database mein "users" collection banegi.
const User = mongoose.model("User", userSchema);

module.exports = User;
