const User = require("../models/User");
const Post = require("../models/Post");
const Report = require("../models/Report");
const Setting = require("../models/Setting");
const { deleteFromCloudinary } = require("../config/cloudinary");

// All of these functions are for admins only.
// The routes already check protect + adminOnly middleware first.

// GET /api/admin/overview
// Top dashboard numbers: total users, posts, reels, and open reports.
async function getOverview(req, res) {
  try {
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments({ type: "post" });
    const totalReels = await Post.countDocuments({ type: "reel" });
    const openReports = await Report.countDocuments({ status: "open" });
    const blockedUsers = await User.countDocuments({ isBlocked: true });

    // How many new users signed up each day over the last 7 days, for the growth chart.
    const growth = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);
      dayStart.setDate(dayStart.getDate() - i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);
      const count = await User.countDocuments({ createdAt: { $gte: dayStart, $lt: dayEnd } });
      growth.push({ day: dayStart.toLocaleDateString("en-US", { weekday: "short" }), users: count });
    }

    return res.json({
      success: true,
      stats: { totalUsers, totalPosts, totalReels, openReports, blockedUsers },
      growth,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/admin/users?search=name
// List of all users, with search. Never sends passwords.
async function getAllUsers(req, res) {
  try {
    const search = req.query.search || "";
    const users = await User.find({
      $or: [
        { username: { $regex: search, $options: "i" } },
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ],
    })
      .select("username fullName profilePic role isBlocked isVerified createdAt")
      .sort({ createdAt: -1 });
    return res.json({ success: true, users });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/users/:id/block
// Blocks or unblocks a user. A blocked user cannot log in.
async function toggleBlockUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    user.isBlocked = !user.isBlocked;
    await user.save();
    return res.json({
      success: true,
      message: user.isBlocked ? "User blocked" : "User unblocked",
      isBlocked: user.isBlocked,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/users/:id/verify
// Gives or removes a user's verified badge.
async function toggleVerifyUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    user.isVerified = !user.isVerified;
    await user.save();
    return res.json({
      success: true,
      message: user.isVerified ? "User verified" : "Verified badge removed",
      isVerified: user.isVerified,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/users/:id/role
// Makes a user an admin or turns an admin back into a regular user.
async function toggleAdminRole(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    user.role = user.role === "admin" ? "user" : "admin";
    await user.save();
    return res.json({ success: true, message: "Role changed: " + user.role, role: user.role });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/admin/users/:id
// Permanently deletes a user and all of their posts.
async function deleteUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    // Also clean up the Cloudinary files for the user's posts.
    const userPosts = await Post.find({ user: user._id });
    for (const post of userPosts) {
      await deleteFromCloudinary(post.imagePublicId, "image");
      await deleteFromCloudinary(post.videoPublicId, "video");
    }
    await Post.deleteMany({ user: user._id });
    await user.deleteOne();
    return res.json({ success: true, message: "User deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/admin/content
// All posts and reels for moderation, newest first.
async function getAllContent(req, res) {
  try {
    const posts = await Post.find()
      .populate("user", "username fullName profilePic")
      .populate("comments.user", "username fullName profilePic")
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json({ success: true, posts });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/admin/content/:id
// An admin can delete anyone's post or reel.
async function deleteContent(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    await deleteFromCloudinary(post.imagePublicId, "image");
    await deleteFromCloudinary(post.videoPublicId, "video");
    await post.deleteOne();
    return res.json({ success: true, message: "Content deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/admin/content/:id/comments/:commentId
// An admin can delete any comment on a post.
async function deleteCommentByAdmin(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    post.comments = post.comments.filter((c) => String(c._id) !== req.params.commentId);
    await post.save();
    return res.json({ success: true, message: "Comment deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/admin/reports
// All reports: who filed it, against whom, and what the reason is.
async function getReports(req, res) {
  try {
    const reports = await Report.find()
      .populate("reporter", "username fullName profilePic")
      .populate("reportedUser", "username fullName profilePic isBlocked")
      .populate("reportedPost", "imageUrl caption type")
      .sort({ createdAt: -1 });
    return res.json({ success: true, reports });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/reports/:id
// The report's outcome: resolved (action taken) or dismissed (report was invalid).
async function updateReportStatus(req, res) {
  try {
    const { status } = req.body;
    if (!["resolved", "dismissed", "open"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: "Report not found" });
    report.status = status;
    await report.save();
    return res.json({ success: true, message: "Report " + status, report });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/admin/settings
// Returns the website settings. On first run, default settings are created.
async function getSettings(req, res) {
  try {
    let settings = await Setting.findOne();
    if (!settings) settings = await Setting.create({});
    return res.json({ success: true, settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/settings
// Admin updates settings: site name, maintenance mode, registration on/off.
async function updateSettings(req, res) {
  try {
    let settings = await Setting.findOne();
    if (!settings) settings = await Setting.create({});

    const { siteName, tagline, maintenanceMode, allowRegistration, autoModeration } = req.body;
    if (siteName !== undefined) settings.siteName = siteName;
    if (tagline !== undefined) settings.tagline = tagline;
    if (maintenanceMode !== undefined) settings.maintenanceMode = maintenanceMode;
    if (allowRegistration !== undefined) settings.allowRegistration = allowRegistration;
    if (autoModeration !== undefined) settings.autoModeration = autoModeration;

    await settings.save();
    return res.json({ success: true, message: "Settings saved", settings });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = {
  getOverview,
  getAllUsers,
  toggleBlockUser,
  toggleVerifyUser,
  toggleAdminRole,
  deleteUser,
  getAllContent,
  deleteContent,
  deleteCommentByAdmin,
  getReports,
  updateReportStatus,
  getSettings,
  updateSettings,
};
