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

// Only a logged-in user can send and read messages.
// The /message/:id routes are for a specific message (delete/react),
// while the /:userId routes are for the full chat with a user.

/**
 * @openapi
 * /messages/conversations:
 *   get:
 *     tags: [Messages]
 *     summary: All your conversations (last message, unread count, online status)
 *     responses:
 *       200:
 *         description: Conversations list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 conversations:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       user: { $ref: "#/components/schemas/User" }
 *                       lastMessage: { type: string }
 *                       lastMessageAt: { type: string, format: date-time }
 *                       unread: { type: integer, example: 2 }
 *                       isOnline: { type: boolean }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/conversations", protect, getConversations);

/**
 * @openapi
 * /messages/{userId}:
 *   get:
 *     tags: [Messages]
 *     summary: Full chat with a user (their messages are marked as seen)
 *     parameters:
 *       - name: userId
 *         in: path
 *         required: true
 *         description: ID of the other user
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Messages (oldest to newest)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 messages:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/Message" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/:userId", protect, getMessages);

/**
 * @openapi
 * /messages/{userId}:
 *   post:
 *     tags: [Messages]
 *     summary: Send a message to a user (text, photo, or both)
 *     description: REST fallback; Socket.io also delivers messages in realtime.
 *     parameters:
 *       - name: userId
 *         in: path
 *         required: true
 *         description: Receiver's ID
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text: { type: string, example: "How are you?" }
 *               image: { type: string, description: "Photo URL (optional)", example: "/uploads/123-pic.jpg" }
 *     responses:
 *       201:
 *         description: Message sent
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { $ref: "#/components/schemas/Message" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:userId", protect, sendMessage);

/**
 * @openapi
 * /messages/{userId}/seen:
 *   put:
 *     tags: [Messages]
 *     summary: Mark all messages from this user as seen
 *     parameters:
 *       - name: userId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Marked as seen
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/:userId/seen", protect, markSeen);

/**
 * @openapi
 * /messages/message/{id}:
 *   delete:
 *     tags: [Messages]
 *     summary: Delete a message you sent (soft delete)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Message deleted
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.delete("/message/:id", protect, deleteMessage);

/**
 * @openapi
 * /messages/message/{id}/react:
 *   post:
 *     tags: [Messages]
 *     summary: Add/change/remove an emoji reaction on a message
 *     description: Sending the same emoji again removes the reaction.
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [emoji]
 *             properties:
 *               emoji: { type: string, example: "❤️" }
 *     responses:
 *       200:
 *         description: Updated reactions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 reactions:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       user: { type: string }
 *                       emoji: { type: string }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/message/:id/react", protect, reactToMessage);

module.exports = router;
