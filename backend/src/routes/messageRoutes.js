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

/**
 * @openapi
 * /messages/conversations:
 *   get:
 *     tags: [Messages]
 *     summary: Apni saari conversations (aakhri message, unread count, online status)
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
 *     summary: Kisi user ke saath poori chat (unke messages seen mark ho jate hain)
 *     parameters:
 *       - name: userId
 *         in: path
 *         required: true
 *         description: Doosre user ka ID
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Messages (purane se naye)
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
 *     summary: Kisi user ko message bhejein (text, photo, ya dono)
 *     description: REST fallback hai; realtime ke liye Socket.io bhi message deliver karta hai.
 *     parameters:
 *       - name: userId
 *         in: path
 *         required: true
 *         description: Receiver ka ID
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text: { type: string, example: "Kya haal hai?" }
 *               image: { type: string, description: "Photo URL (optional)", example: "/uploads/123-pic.jpg" }
 *     responses:
 *       201:
 *         description: Message bhej diya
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
 *     summary: Is user ke saare messages seen mark karein
 *     parameters:
 *       - name: userId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Seen mark ho gaya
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
 *     summary: Apna bheja message delete karein (soft delete)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Message delete ho gaya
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
 *     summary: Message par emoji reaction lagayein/badlein/hataein
 *     description: Wahi emoji dobara bhejne se reaction hat jata hai.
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
