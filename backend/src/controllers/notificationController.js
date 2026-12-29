const Notification = require("../models/Notification");
const User = require("../models/User");

// GET /api/notifications
// Meri saari notifications nayi se purani, saath mein follow requests ki list bhi,
// taake Notifications page aik hi request mein sab dikha sakay.
async function getNotifications(req, res) {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .populate("fromUser", "username fullName profilePic isVerified")
      .populate("post", "imageUrl caption")
      .sort({ createdAt: -1 })
      .limit(50);

    const me = await User.findById(req.user._id)
      .populate("followRequests", "username fullName profilePic isVerified");

    return res.json({
      success: true,
      notifications,
      followRequests: me.followRequests,
      unread: notifications.filter((n) => !n.isRead).length,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/notifications/read
// Saari notifications parhi hui mark kar deta hai, badge khatam ho jata hai.
async function markAllRead(req, res) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    return res.json({ success: true, message: "Saari notifications parh li gayi" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = { getNotifications, markAllRead };
