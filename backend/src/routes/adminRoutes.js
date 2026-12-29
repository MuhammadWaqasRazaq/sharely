const express = require("express");
const {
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
} = require("../controllers/adminController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// Admin ki har API par do check lagte hain:
// protect = login hai ya nahi, adminOnly = role admin hai ya nahi.
router.use(protect, adminOnly);

router.get("/overview", getOverview);
router.get("/users", getAllUsers);
router.put("/users/:id/block", toggleBlockUser);
router.put("/users/:id/verify", toggleVerifyUser);
router.put("/users/:id/role", toggleAdminRole);
router.delete("/users/:id", deleteUser);
router.get("/content", getAllContent);
router.delete("/content/:id", deleteContent);
router.delete("/content/:id/comments/:commentId", deleteCommentByAdmin);
router.get("/reports", getReports);
router.put("/reports/:id", updateReportStatus);
router.get("/settings", getSettings);
router.put("/settings", updateSettings);

module.exports = router;
