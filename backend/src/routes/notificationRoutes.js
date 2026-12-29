const express = require("express");
const { getNotifications, markAllRead } = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Apni notifications sirf khud dekh sakte ho.
router.get("/", protect, getNotifications);
router.put("/read", protect, markAllRead);

module.exports = router;
