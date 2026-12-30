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

/**
 * @openapi
 * /posts:
 *   post:
 *     tags: [Posts]
 *     summary: Nayi post ya reel banayein
 *     description: Photo post ke liye imageUrl zaroori hai. Reel (type reel) ke liye video zaroori hai. Files pehle /api/upload ya /api/upload/video se upload karein.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type: { type: string, enum: [post, reel], default: post }
 *               imageUrl: { type: string, description: "Photo post ka URL (ya reel ka thumbnail)", example: "/uploads/123-photo.jpg" }
 *               imagePublicId: { type: string, example: "" }
 *               video: { type: string, description: "Reel ka video URL", example: "/uploads/123-reel.mp4" }
 *               videoPublicId: { type: string, example: "" }
 *               thumbnail: { type: string, description: "Reel thumbnail (optional)", example: "/uploads/123-thumb.jpg" }
 *               duration: { type: number, description: "Reel duration in seconds", example: 15 }
 *               caption: { type: string, example: "Beautiful day!" }
 *               location: { type: string, example: "Lahore" }
 *     responses:
 *       201:
 *         description: Post/reel ban gayi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 post: { $ref: "#/components/schemas/Post" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/", protect, createPost);

/**
 * @openapi
 * /posts/feed:
 *   get:
 *     tags: [Posts]
 *     summary: Home feed (apni aur following users ki posts)
 *     responses:
 *       200:
 *         description: Feed posts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 posts:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/Post" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/feed", protect, getFeed);

/**
 * @openapi
 * /posts/explore:
 *   get:
 *     tags: [Posts]
 *     summary: Explore feed (sab ki latest posts aur reels, max 30)
 *     responses:
 *       200:
 *         description: Explore posts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 posts:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/Post" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/explore", protect, getExplore);

/**
 * @openapi
 * /posts/reels:
 *   get:
 *     tags: [Posts]
 *     summary: Reels feed (sirf video wali reels, max 30)
 *     responses:
 *       200:
 *         description: Reels
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 posts:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/Post" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/reels", protect, getReels);

/**
 * @openapi
 * /posts/{id}:
 *   get:
 *     tags: [Posts]
 *     summary: Aik post ki poori detail (comments samait)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Post detail
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 post: { $ref: "#/components/schemas/Post" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/:id", protect, getPostById);

/**
 * @openapi
 * /posts/{id}/like:
 *   post:
 *     tags: [Posts]
 *     summary: Post like/unlike toggle karein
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
 *                 likes: { type: integer, example: 12 }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/like", protect, toggleLike);

/**
 * @openapi
 * /posts/{id}/save:
 *   post:
 *     tags: [Posts]
 *     summary: Post ko saved list mein dalen ya nikalen (toggle)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Save state
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 saved: { type: boolean }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/save", protect, toggleSave);

/**
 * @openapi
 * /posts/{id}/comments:
 *   post:
 *     tags: [Posts]
 *     summary: Post par comment karein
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
 *               text: { type: string, example: "Nice photo!" }
 *     responses:
 *       201:
 *         description: Comment ho gaya, updated post
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 post: { $ref: "#/components/schemas/Post" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/comments", protect, addComment);

/**
 * @openapi
 * /posts/{id}/comments/{commentId}:
 *   delete:
 *     tags: [Posts]
 *     summary: Comment delete karein (comment owner ya post owner)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *       - name: commentId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comment delete ho gaya
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.delete("/:id/comments/:commentId", protect, deleteComment);

/**
 * @openapi
 * /posts/{id}/share:
 *   post:
 *     tags: [Posts]
 *     summary: Post ka share count barhayein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Updated share count
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 shares: { type: integer, example: 3 }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/share", protect, sharePost);

/**
 * @openapi
 * /posts/{id}/view:
 *   post:
 *     tags: [Posts]
 *     summary: Reel/post ka view count barhayein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Updated view count
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 views: { type: integer, example: 42 }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/view", protect, viewPost);

/**
 * @openapi
 * /posts/{id}/comments/{commentId}/like:
 *   post:
 *     tags: [Posts]
 *     summary: Comment like/unlike toggle karein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *       - name: commentId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comment like state
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 liked: { type: boolean }
 *                 likes: { type: integer, example: 2 }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/comments/:commentId/like", protect, toggleCommentLike);

/**
 * @openapi
 * /posts/{id}:
 *   delete:
 *     tags: [Posts]
 *     summary: Apni post delete karein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Post delete ho gayi
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.delete("/:id", protect, deletePost);

module.exports = router;
