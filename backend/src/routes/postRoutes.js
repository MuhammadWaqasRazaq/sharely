const express = require("express");
const {
  createPost,
  getFeed,
  getExplore,
  getReels,
  getPostById,
  toggleLike,
  toggleSave,
  addComment,
  deleteComment,
  sharePost,
  toggleCommentLike,
  viewPost,
  deletePost,
} = require("../controllers/postController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Posts ki saari APIs login ke baghair nahi chalti.
// /feed, /explore, /reels ko /:id se pehle rakha hai taake woh ID na samjhe jayen.
router.post("/", protect, createPost);
router.get("/feed", protect, getFeed);
router.get("/explore", protect, getExplore);
router.get("/reels", protect, getReels);
router.get("/:id", protect, getPostById);
router.post("/:id/like", protect, toggleLike);
router.post("/:id/save", protect, toggleSave);
router.post("/:id/comments", protect, addComment);
router.delete("/:id/comments/:commentId", protect, deleteComment);
router.post("/:id/share", protect, sharePost);
router.post("/:id/view", protect, viewPost);
router.post("/:id/comments/:commentId/like", protect, toggleCommentLike);
router.delete("/:id", protect, deletePost);

module.exports = router;
