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

/**
 * @openapi
 * /stories:
 *   post:
 *     tags: [Stories]
 *     summary: Nayi story banayein (24 ghantay baad khud expire)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image: { type: string, description: "/api/upload se mila URL", example: "/uploads/123-story.jpg" }
 *               imagePublicId: { type: string, example: "" }
 *               caption: { type: string, example: "Good morning!" }
 *     responses:
 *       201:
 *         description: Story lag gayi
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
 *     summary: Stories feed (apni aur following users ki active stories, user ke hisaab se grouped)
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
 *     summary: Story ko viewed mark karein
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
 *     summary: Story like/unlike toggle karein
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
 *     summary: Story ka reply bhejein (story owner ki chat mein message ban kar jata hai)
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
 *         description: Reply bhej diya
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
 *     summary: Apni story delete karein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Story delete ho gayi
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
