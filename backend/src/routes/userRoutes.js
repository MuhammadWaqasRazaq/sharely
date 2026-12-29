const express = require("express");
const {
  getSuggestedUsers,
  searchUsers,
  getUserProfile,
  editProfile,
  followUser,
  unfollowUser,
  getFollowList,
  acceptFollowRequest,
  deleteFollowRequest,
} = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Saari user APIs ke liye login zaroori hai, is liye har route par protect laga hai.
// Note: /suggested aur /search ko /:username se pehle rakha hai,
// warna Express "suggested" ko bhi username samajh lega.
router.get("/suggested", protect, getSuggestedUsers);
router.get("/search", protect, searchUsers);
router.put("/profile", protect, editProfile);
router.post("/follow-requests/:id/accept", protect, acceptFollowRequest);
router.delete("/follow-requests/:id", protect, deleteFollowRequest);
router.get("/:username", protect, getUserProfile);
router.get("/:username/:type", protect, getFollowList);
router.post("/:id/follow", protect, followUser);
router.post("/:id/unfollow", protect, unfollowUser);

module.exports = router;
