const express = require("express");
const {
  getSuggestedUsers,
  searchUsers,
  getUserProfile,
  editProfile,
  followUser,
  unfollowUser,
  getFollowList,
  getSavedPosts,
  acceptFollowRequest,
  deleteFollowRequest,
} = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Login is required for all user APIs, so protect is applied to every route.
// Note: /suggested and /search are placed before /:username,
// otherwise Express would treat "suggested" as a username too.

/**
 * @openapi
 * /users/suggested:
 *   get:
 *     tags: [Users]
 *     summary: Suggested users (users you don't follow yet)
 *     responses:
 *       200:
 *         description: Suggested users (max 5)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 users:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/User" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/suggested", protect, getSuggestedUsers);

/**
 * @openapi
 * /users/search:
 *   get:
 *     tags: [Users]
 *     summary: Search users by name or username
 *     parameters:
 *       - name: q
 *         in: query
 *         required: false
 *         schema: { type: string }
 *         example: ali
 *     responses:
 *       200:
 *         description: Matching users (max 20)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 users:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/User" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/search", protect, searchUsers);

/**
 * @openapi
 * /users/profile:
 *   put:
 *     tags: [Users]
 *     summary: Edit your profile
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullName: { type: string, example: "Ali Ahmed" }
 *               bio: { type: string, example: "Photography lover" }
 *               website: { type: string, example: "https://ali.dev" }
 *               profilePic: { type: string, description: "URL returned from /api/upload", example: "/uploads/123-pic.jpg" }
 *               isPrivate: { type: boolean, example: true }
 *     responses:
 *       200:
 *         description: Profile updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 user: { $ref: "#/components/schemas/User" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/profile", protect, editProfile);

/**
 * @openapi
 * /users/saved:
 *   get:
 *     tags: [Users]
 *     summary: Posts and reels saved by the logged-in user
 *     responses:
 *       200:
 *         description: Saved posts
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
router.get("/saved", protect, getSavedPosts);

/**
 * @openapi
 * /users/follow-requests/{id}/accept:
 *   post:
 *     tags: [Users]
 *     summary: Accept a follow request
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the requesting user
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Request accepted
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/follow-requests/:id/accept", protect, acceptFollowRequest);

/**
 * @openapi
 * /users/follow-requests/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Delete a follow request
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the requesting user
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Request deleted
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.delete("/follow-requests/:id", protect, deleteFollowRequest);

/**
 * @openapi
 * /users/{username}:
 *   get:
 *     tags: [Users]
 *     summary: User's profile and their posts
 *     description: Returns the user profile once along with their posts. Each post's `user` field is only the user id (not populated), because the profile object is already included in the same response.
 *     parameters:
 *       - $ref: "#/components/parameters/Username"
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 user: { $ref: "#/components/schemas/User" }
 *                 posts:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/Post" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/:username", protect, getUserProfile);

/**
 * @openapi
 * /users/{username}/{type}:
 *   get:
 *     tags: [Users]
 *     summary: Followers or following list
 *     parameters:
 *       - $ref: "#/components/parameters/Username"
 *       - name: type
 *         in: path
 *         required: true
 *         schema: { type: string, enum: [followers, following] }
 *     responses:
 *       200:
 *         description: Users list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 users:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/User" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/:username/:type", protect, getFollowList);

/**
 * @openapi
 * /users/{id}/follow:
 *   post:
 *     tags: [Users]
 *     summary: Follow a user (sends a follow request for private accounts)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Follow or follow request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 requested: { type: boolean, description: "true for private accounts" }
 *                 following: { type: boolean, description: "true for public accounts" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/follow", protect, followUser);

/**
 * @openapi
 * /users/{id}/unfollow:
 *   post:
 *     tags: [Users]
 *     summary: Unfollow a user
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Unfollowed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 following: { type: boolean, example: false }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/:id/unfollow", protect, unfollowUser);

module.exports = router;
