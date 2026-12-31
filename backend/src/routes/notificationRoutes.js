const express = require("express");
const { getNotifications, markAllRead } = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// You can only view your own notifications.

/**
 * @openapi
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: Your latest notifications and pending follow requests
 *     responses:
 *       200:
 *         description: Notifications list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 notifications:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/Notification" }
 *                 followRequests:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/User" }
 *                 unread: { type: integer, example: 3 }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/", protect, getNotifications);

/**
 * @openapi
 * /notifications/read:
 *   put:
 *     tags: [Notifications]
 *     summary: Mark all notifications as read
 *     responses:
 *       200:
 *         description: All marked as read
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/read", protect, markAllRead);

module.exports = router;
