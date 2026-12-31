const Report = require("../models/Report");

// POST /api/reports
// A user reports a post or another user.
// The report goes to the admin dashboard, where the admin takes action.
async function createReport(req, res) {
  try {
    const { reportedUser, reportedPost, reason } = req.body;
    if (!reason) {
      return res.status(400).json({ success: false, message: "A reason for the report is required" });
    }
    if (!reportedUser && !reportedPost) {
      return res.status(400).json({ success: false, message: "Tell us who or what you are reporting" });
    }
    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: reportedUser || null,
      reportedPost: reportedPost || null,
      reason,
    });
    return res.status(201).json({ success: true, message: "Report submitted", report });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = { createReport };
