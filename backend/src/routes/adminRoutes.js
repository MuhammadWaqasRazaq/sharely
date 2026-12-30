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

// Admin ki har API par do check lagte hain:
// protect = login hai ya nahi, adminOnly = role admin hai ya nahi.
router.use(protect, adminOnly);

/**
 * @openapi
 * /admin/overview:
 *   get:
 *     tags: [Admin]
 *     summary: Dashboard stats aur 7-din ka user growth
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
 *     summary: Saare users ki list (search ke saath)
 *     parameters:
 *       - name: search
 *         in: query
 *         required: false
 *         description: username, fullName ya email mein search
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
 *     summary: User ko block/unblock karein (toggle)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Block state badal gaya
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
 *     summary: User ko verified badge dein ya hatayein (toggle)
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Verified state badal gaya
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
 *     summary: User ka role admin/user toggle karein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Role badal gaya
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
 *     summary: User aur uski saari posts delete karein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: User delete ho gaya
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
 *     summary: Moderation ke liye latest 50 posts/reels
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
 *     summary: Kisi ki bhi post/reel delete karein
 *     parameters:
 *       - $ref: "#/components/parameters/MongoId"
 *     responses:
 *       200:
 *         description: Content delete ho gaya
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
 *     summary: Kisi post ka koi bhi comment delete karein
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
router.delete("/content/:id/comments/:commentId", deleteCommentByAdmin);

/**
 * @openapi
 * /admin/reports:
 *   get:
 *     tags: [Admin]
 *     summary: Saari reports (kis ne ki, kis ke khilaf, wajah)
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
 *     summary: Report ka status update karein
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
 *         description: Report status update ho gaya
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
 *     summary: Website settings update karein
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
 *         description: Settings save ho gayi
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
