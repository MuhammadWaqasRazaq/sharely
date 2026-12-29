const express = require("express");
const {
  getConversations,
  getMessages,
  sendMessage,
  markSeen,
  deleteMessage,
  reactToMessage,
} = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Messages sirf login user bhej aur parh sakta hai.
// /message/:id wale routes aik khaas message ke liye hain (delete/react),
// /:userId wale aik user ke saath poori chat ke liye.
router.get("/conversations", protect, getConversations);
router.get("/:userId", protect, getMessages);
router.post("/:userId", protect, sendMessage);
router.put("/:userId/seen", protect, markSeen);
router.delete("/message/:id", protect, deleteMessage);
router.post("/message/:id/react", protect, reactToMessage);

module.exports = router;
