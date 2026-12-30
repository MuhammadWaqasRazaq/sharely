const express = require("express");
const {
  getSuggestedUsers,
  searchUsers,
  getUserProfile,
  editProfile,
  followUser,
  unfollowUser,
  getFollowList,
  acceptFollowRequest,
  deleteFollowRequest,
} = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Saari user APIs ke liye login zaroori hai, is liye har route par protect laga hai.
// Note: /suggested aur /search ko /:username se pehle rakha hai,
// warna Express "suggested" ko bhi username samajh lega.

/**
 * @openapi
 * /users/suggested:
 *   get:
 *     tags: [Users]
 *     summary: Suggested users (jinhein abhi follow nahi karte)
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
 *     summary: Naam ya username se users search karein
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
 *     summary: Apni profile edit karein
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
 *               profilePic: { type: string, description: "/api/upload se mila URL", example: "/uploads/123-pic.jpg" }
 *               isPrivate: { type: boolean, example: true }
 *     responses:
 *       200:
 *         description: Profile update ho gayi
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
 * /users/follow-requests/{id}/accept:
 *   post:
 *     tags: [Users]
 *     summary: Follow request accept karein
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Requester user ka ID
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Request accept ho gayi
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
 *     summary: Follow request delete karein
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Requester user ka ID
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Request delete ho gayi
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
 *     summary: User ki profile aur uski posts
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
 *     summary: Followers ya following list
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
 *     summary: User ko follow karein (private account par follow request)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Follow ya follow request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 requested: { type: boolean, description: "Private account par true" }
 *                 following: { type: boolean, description: "Public account par true" }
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
 *     summary: User ko unfollow karein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Unfollow ho gaya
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
