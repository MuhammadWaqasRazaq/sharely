const express = require("express");
const {
  getOverview,
  getAllUsers,
  toggleBlockUser,
  toggleVerifyUser,
  toggleAdminRole,
  deleteUser,
  getAllContent,
  deleteContent,
  deleteCommentByAdmin,
  getReports,
  updateReportStatus,
  getSettings,
  updateSettings,
} = require("../controllers/adminController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// Every admin API goes through two checks:
// protect = whether the user is logged in, adminOnly = whether the role is admin.
router.use(protect, adminOnly);

/**
 * @openapi
 * /admin/overview:
 *   get:
 *     tags: [Admin]
 *     summary: Dashboard stats and 7-day user growth
 *     responses:
 *       200:
 *         description: Overview data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 stats:
 *                   type: object
 *                   properties:
 *                     totalUsers: { type: integer }
 *                     totalPosts: { type: integer }
 *                     totalReels: { type: integer }
 *                     openReports: { type: integer }
 *                     blockedUsers: { type: integer }
 *                 growth:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       day: { type: string, example: "Mon" }
 *                       users: { type: integer }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/overview", getOverview);

/**
 * @openapi
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: List of all users (with search)
 *     parameters:
 *       - name: search
 *         in: query
 *         required: false
 *         description: Search by username, fullName, or email
 *         schema: { type: string }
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
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/users", getAllUsers);

/**
 * @openapi
 * /admin/users/{id}/block:
 *   put:
 *     tags: [Admin]
 *     summary: Block/unblock a user (toggle)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Block state changed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 isBlocked: { type: boolean }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/users/:id/block", toggleBlockUser);

/**
 * @openapi
 * /admin/users/{id}/verify:
 *   put:
 *     tags: [Admin]
 *     summary: Give or remove a user's verified badge (toggle)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Verified state changed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 isVerified: { type: boolean }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/users/:id/verify", toggleVerifyUser);

/**
 * @openapi
 * /admin/users/{id}/role:
 *   put:
 *     tags: [Admin]
 *     summary: Toggle a user's role between admin/user
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Role changed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 role: { type: string, enum: [user, admin] }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/users/:id/role", toggleAdminRole);

/**
 * @openapi
 * /admin/users/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete a user and all of their posts
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: User deleted
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.delete("/users/:id", deleteUser);

/**
 * @openapi
 * /admin/content:
 *   get:
 *     tags: [Admin]
 *     summary: Latest 50 posts/reels for moderation
 *     responses:
 *       200:
 *         description: Content list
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
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/content", getAllContent);

/**
 * @openapi
 * /admin/content/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete any user's post/reel
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Content deleted
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.delete("/content/:id", deleteContent);

/**
 * @openapi
 * /admin/content/{id}/comments/{commentId}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete any comment on any post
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
router.delete("/content/:id/comments/:commentId", deleteCommentByAdmin);

/**
 * @openapi
 * /admin/reports:
 *   get:
 *     tags: [Admin]
 *     summary: All reports (who filed them, against whom, and the reason)
 *     responses:
 *       200:
 *         description: Reports list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 reports:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/Report" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/reports", getReports);

/**
 * @openapi
 * /admin/reports/{id}:
 *   put:
 *     tags: [Admin]
 *     summary: Update a report's status
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [open, resolved, dismissed] }
 *     responses:
 *       200:
 *         description: Report status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 report: { $ref: "#/components/schemas/Report" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       404: { $ref: "#/components/responses/NotFound" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/reports/:id", updateReportStatus);

/**
 * @openapi
 * /admin/settings:
 *   get:
 *     tags: [Admin]
 *     summary: Website settings
 *     responses:
 *       200:
 *         description: Settings
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 settings: { $ref: "#/components/schemas/Settings" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.get("/settings", getSettings);

/**
 * @openapi
 * /admin/settings:
 *   put:
 *     tags: [Admin]
 *     summary: Update website settings
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               siteName: { type: string, example: "Sharely" }
 *               tagline: { type: string, example: "Share your moments" }
 *               maintenanceMode: { type: boolean, example: false }
 *               allowRegistration: { type: boolean, example: true }
 *               autoModeration: { type: boolean, example: false }
 *     responses:
 *       200:
 *         description: Settings saved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 settings: { $ref: "#/components/schemas/Settings" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/settings", updateSettings);

module.exports = router;
