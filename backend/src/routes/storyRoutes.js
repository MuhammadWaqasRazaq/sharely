const express = require("express");
const {
  createStory,
  getStoriesFeed,
  viewStory,
  toggleStoryLike,
  replyToStory,
  deleteStory,
} = require("../controllers/storyController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Stories ki saari APIs login ke baghair nahi chalti.
router.post("/", protect, createStory);
router.get("/", protect, getStoriesFeed);
router.post("/:id/view", protect, viewStory);
router.post("/:id/like", protect, toggleStoryLike);
router.post("/:id/reply", protect, replyToStory);
router.delete("/:id", protect, deleteStory);

module.exports = router;
