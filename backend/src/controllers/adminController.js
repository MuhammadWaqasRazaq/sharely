const User = require("../models/User");
const Post = require("../models/Post");
const Report = require("../models/Report");
const Setting = require("../models/Setting");
const { deleteFromCloudinary } = require("../config/cloudinary");

// Yeh saare functions sirf admin ke liye hain.
// Routes mein protect + adminOnly middleware pehle hi check kar leta hai.

// GET /api/admin/overview
// Dashboard ke upar walay numbers: total users, posts, reels aur open reports.
async function getOverview(req, res) {
  try {
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments({ type: "post" });
    const totalReels = await Post.countDocuments({ type: "reel" });
    const openReports = await Report.countDocuments({ status: "open" });
    const blockedUsers = await User.countDocuments({ isBlocked: true });

    // Aakhri 7 din mein roz kitne naye users aaye, growth chart ke liye.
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

// GET /api/admin/users?search=naam
// Saare users ki list, search ke saath. Password kabhi nahi bhejte.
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
      .select("-password")
      .sort({ createdAt: -1 });
    return res.json({ success: true, users });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/users/:id/block
// User ko block ya unblock karta hai. Blocked user login nahi kar sakta.
async function toggleBlockUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User nahi mila" });
    user.isBlocked = !user.isBlocked;
    await user.save();
    return res.json({
      success: true,
      message: user.isBlocked ? "User block ho gaya" : "User unblock ho gaya",
      isBlocked: user.isBlocked,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/users/:id/verify
// User ko verified badge deta ya hatata hai.
async function toggleVerifyUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User nahi mila" });
    user.isVerified = !user.isVerified;
    await user.save();
    return res.json({
      success: true,
      message: user.isVerified ? "User verified ho gaya" : "Verified badge hat gaya",
      isVerified: user.isVerified,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/admin/users/:id/role
// User ko admin banata ya admin se aam user kar deta hai.
async function toggleAdminRole(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User nahi mila" });
    user.role = user.role === "admin" ? "user" : "admin";
    await user.save();
    return res.json({ success: true, message: "Role badal gaya: " + user.role, role: user.role });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/admin/users/:id
// User aur uski saari posts hamesha ke liye delete kar deta hai.
async function deleteUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User nahi mila" });
    // User ki posts ki Cloudinary files bhi saath saaf karo.
    const userPosts = await Post.find({ user: user._id });
    for (const post of userPosts) {
      await deleteFromCloudinary(post.imagePublicId, "image");
      await deleteFromCloudinary(post.videoPublicId, "video");
    }
    await Post.deleteMany({ user: user._id });
    await user.deleteOne();
    return res.json({ success: true, message: "User delete ho gaya" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/admin/content
// Moderation ke liye saari posts aur reels, nayi se purani.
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
// Admin kisi ki bhi post ya reel delete kar sakta hai.
async function deleteContent(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    await deleteFromCloudinary(post.imagePublicId, "image");
    await deleteFromCloudinary(post.videoPublicId, "video");
    await post.deleteOne();
    return res.json({ success: true, message: "Content delete ho gaya" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/admin/content/:id/comments/:commentId
// Admin kisi post ka koi bhi comment delete kar sakta hai.
async function deleteCommentByAdmin(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    post.comments = post.comments.filter((c) => String(c._id) !== req.params.commentId);
    await post.save();
    return res.json({ success: true, message: "Comment delete ho gaya" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/admin/reports
// Saari reports, kis ne ki, kis ke khilaf, aur wajah kya hai.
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
// Report ka faisla: resolved (action le liya) ya dismissed (report ghalat thi).
async function updateReportStatus(req, res) {
  try {
    const { status } = req.body;
    if (!["resolved", "dismissed", "open"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status ghalat hai" });
    }
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: "Report nahi mili" });
    report.status = status;
    await report.save();
    return res.json({ success: true, message: "Report " + status + " ho gayi", report });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/admin/settings
// Website ki settings deta hai. Pehli dafa hon to default settings ban jati hain.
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
// Admin settings badalta hai: site ka naam, maintenance mode, registration on/off.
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
    return res.json({ success: true, message: "Settings save ho gayi", settings });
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
