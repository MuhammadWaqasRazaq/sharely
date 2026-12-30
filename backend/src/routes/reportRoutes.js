const express = require("express");
const { createReport } = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Report sirf login user kar sakta hai.

/**
 * @openapi
 * /reports:
 *   post:
 *     tags: [Reports]
 *     summary: Kisi post ya user ki report karein
 *     description: reportedUser ya reportedPost mein se kam az kam aik zaroori hai.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reportedUser: { type: string, description: "User ID (optional)", example: "665f1c2a9b1e2a3f4c5d6e7f" }
 *               reportedPost: { type: string, description: "Post ID (optional)", example: "665f1c2a9b1e2a3f4c5d6e80" }
 *               reason: { type: string, example: "Spam content" }
 *     responses:
 *       201:
 *         description: Report bhej di gayi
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
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/", protect, createReport);

module.exports = router;
