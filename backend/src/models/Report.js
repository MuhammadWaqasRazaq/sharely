const mongoose = require("mongoose");

// Report model: when a user reports a post or another user, the report is saved here.
// The admin dashboard displays these reports and the admin takes action.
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
