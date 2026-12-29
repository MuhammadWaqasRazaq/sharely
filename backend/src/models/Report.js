const mongoose = require("mongoose");

// Report model: koi user kisi post ya user ki shikayat kare to yahan save hoti hai.
// Admin dashboard mein yahi reports dikhti hain aur admin action leta hai.
const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reportedPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open" },
  },
  { timestamps: true }
);

const Report = mongoose.model("Report", reportSchema);

module.exports = Report;
