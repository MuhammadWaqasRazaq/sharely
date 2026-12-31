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

// None of the story APIs work without logging in.

/**
 * @openapi
 * /stories:
 *   post:
 *     tags: [Stories]
 *     summary: Create a new story (auto-expires after 24 hours)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image: { type: string, description: "URL returned from /api/upload", example: "/uploads/123-story.jpg" }
 *               imagePublicId: { type: string, example: "" }
 *               caption: { type: string, example: "Good morning!" }
 *     responses:
 *       201:
 *         description: Story posted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 story: { $ref: "#/components/schemas/Story" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/", protect, createStory);

/**
 * @openapi
 * /stories:
 *   get:
 *     tags: [Stories]
 *     summary: Stories feed (active stories from you and users you follow, grouped by user)
 *     responses:
 *       200:
 *         description: Story groups
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 groups:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       user: { $ref: "#/components/schemas/User" }
 *                       stories:
 *                         type: array
 *                         items: { $ref: "#/components/schemas/Story" }
 *                       hasUnseen: { type: boolean }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/", protect, getStoriesFeed);

/**
 * @openapi
 * /stories/{id}/view:
 *   post:
 *     tags: [Stories]
 *     summary: Mark a story as viewed
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Viewers count
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 viewers: { type: integer, example: 5 }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/view", protect, viewStory);

/**
 * @openapi
 * /stories/{id}/like:
 *   post:
 *     tags: [Stories]
 *     summary: Toggle like/unlike on a story
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Like state
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 liked: { type: boolean }
 *                 likes: { type: integer, example: 3 }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/like", protect, toggleStoryLike);

/**
 * @openapi
 * /stories/{id}/reply:
 *   post:
 *     tags: [Stories]
 *     summary: Send a reply to a story (becomes a message in the story owner's chat)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text: { type: string, example: "So pretty!" }
 *     responses:
 *       201:
 *         description: Reply sent
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 data: { $ref: "#/components/schemas/Message" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/reply", protect, replyToStory);

/**
 * @openapi
 * /stories/{id}:
 *   delete:
 *     tags: [Stories]
 *     summary: Delete your own story
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Story deleted
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.delete("/:id", protect, deleteStory);

module.exports = router;
