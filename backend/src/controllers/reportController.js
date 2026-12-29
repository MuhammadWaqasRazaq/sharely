const Report = require("../models/Report");

// POST /api/reports
// Koi user kisi post ya user ki report karta hai.
// Report admin dashboard mein jaati hai, admin wahan se action leta hai.
async function createReport(req, res) {
  try {
    const { reportedUser, reportedPost, reason } = req.body;
    if (!reason) {
      return res.status(400).json({ success: false, message: "Report ki wajah likhna zaroori hai" });
    }
    if (!reportedUser && !reportedPost) {
      return res.status(400).json({ success: false, message: "Batao kis ki report kar rahe ho" });
    }
    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: reportedUser || null,
      reportedPost: reportedPost || null,
      reason,
    });
    return res.status(201).json({ success: true, message: "Report bhej di gayi", report });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = { createReport };
