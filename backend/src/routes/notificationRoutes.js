const express = require("express");
const { getNotifications, markAllRead } = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Apni notifications sirf khud dekh sakte ho.

/**
 * @openapi
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: Apni latest notifications aur pending follow requests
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
 *     summary: Saari notifications ko read mark karein
 *     responses:
 *       200:
 *         description: Sab read mark ho gayi
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/read", protect, markAllRead);

module.exports = router;
