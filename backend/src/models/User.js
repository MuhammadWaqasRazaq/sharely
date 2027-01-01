const mongoose = require("mongoose");

// This schema defines how a user's data is stored in the database.
// Fields not yet in use (followers, bio, etc.) are included in advance
// for upcoming features.
const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, "Username must be at least 3 characters long"],
      maxlength: [15, "Username cannot be longer than 15 characters"],
      match: [/^[a-z0-9._]+$/, "Username can only contain letters, numbers, dots and underscores"],
    },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },

    // Profile fields
    profilePic: { type: String, default: "" },
    bio: { type: String, default: "" },
    website: { type: String, default: "" },
    isPrivate: { type: Boolean, default: false },

    // For follow / unfollow: these lists store the IDs of other users
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Incoming follow requests for private accounts (to accept/delete)
    followRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // IDs of saved posts
    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],

    // For forgot password: the database stores only the hash of the token,
    // not the token itself, so a database leak cannot be used to create a reset link.
    resetPasswordToken: { type: String, default: "" },
    resetPasswordExpire: { type: Date, default: null },
    // For rate limiting: when the last reset request was made
    // (a user cannot request again within 5 minutes).
    lastResetRequest: { type: Date, default: null },

    // For the admin dashboard
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    // Never expose password/reset fields or internal version in API responses.
    toJSON: {
      transform: (doc, ret) => {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.lastResetRequest;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// The model creates the "users" collection in the database from this schema.
const User = mongoose.model("User", userSchema);

module.exports = User;
