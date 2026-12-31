const Notification = require("../models/Notification");
const User = require("../models/User");

// GET /api/notifications
// All my notifications newest first, along with the list of follow requests,
// so the Notifications page can show everything in a single request.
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
// Marks all notifications as read, clearing the badge.
async function markAllRead(req, res) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    return res.json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = { getNotifications, markAllRead };
