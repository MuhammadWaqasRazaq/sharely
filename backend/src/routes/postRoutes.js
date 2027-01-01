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

// All Posts APIs require login.
// /feed, /explore, and /reels are placed before /:id so they are not treated as an ID.

/**
 * @openapi
 * /posts:
 *   post:
 *     tags: [Posts]
 *     summary: Create a new post or reel
 *     description: imageUrl is required for a photo post. video is required for a reel (type reel). Upload files first via /api/upload or /api/upload/video.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type: { type: string, enum: [post, reel], default: post }
 *               imageUrl: { type: string, description: "URL of the photo post (or thumbnail for a reel)", example: "/uploads/123-photo.jpg" }
 *               imagePublicId: { type: string, example: "" }
 *               video: { type: string, description: "URL of the reel video", example: "/uploads/123-reel.mp4" }
 *               videoPublicId: { type: string, example: "" }
 *               thumbnail: { type: string, description: "Reel thumbnail (optional)", example: "/uploads/123-thumb.jpg" }
 *               duration: { type: number, description: "Reel duration in seconds", example: 15 }
 *               caption: { type: string, example: "Beautiful day!" }
 *               location: { type: string, example: "Lahore" }
 *     responses:
 *       201:
 *         description: Post/reel created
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
 *     summary: Home feed (your posts and posts from users you follow)
 *     description: Cursor paginated. Use ?limit=10&cursor=<nextCursor> for the next page.
 *     parameters:
 *       - { in: query, name: limit, schema: { type: integer, maximum: 30, default: 10 }, description: Posts per page }
 *       - { in: query, name: cursor, schema: { type: string }, description: nextCursor from the previous response }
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
 *     summary: Explore feed (latest posts and reels from everyone, cursor paginated)
 *     parameters:
 *       - { in: query, name: limit, schema: { type: integer, maximum: 30, default: 10 }, description: Posts per page }
 *       - { in: query, name: cursor, schema: { type: string }, description: nextCursor from the previous response }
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
 *     summary: Reels feed (video reels only, cursor paginated)
 *     parameters:
 *       - { in: query, name: limit, schema: { type: integer, maximum: 30, default: 10 }, description: Reels per page }
 *       - { in: query, name: cursor, schema: { type: string }, description: nextCursor from the previous response }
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
 *     summary: Full details of a single post (including comments)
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
 *     summary: Toggle like/unlike on a post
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
 *     summary: Add or remove a post from the saved list (toggle)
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
 *     summary: Comment on a post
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
 *         description: Comment added; returns updated post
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
 *     summary: Delete a comment (comment owner or post owner)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *       - name: commentId
 *         in: path
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comment deleted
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
 *     summary: Increment a post's share count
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
 *     summary: Increment a reel/post's view count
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
 *     summary: Toggle like/unlike on a comment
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
 *     summary: Delete your post
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Post deleted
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
