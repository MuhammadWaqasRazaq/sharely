const express = require("express");
const {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Create a new account (sets login cookie + returns token in response)
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, username, email, password]
 *             properties:
 *               fullName: { type: string, example: "Ali Ahmed" }
 *               username: { type: string, example: "ali" }
 *               email: { type: string, format: email, example: "ali@example.com" }
 *               password: { type: string, minLength: 6, example: "secret123" }
 *     responses:
 *       201:
 *         description: Account created; token set in cookie and also returned in response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 token: { type: string, description: "Mobile app should save this and send it in the Bearer header" }
 *                 user: { $ref: "#/components/schemas/User" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/register", registerUser);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in with email and password
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email, example: "ali@example.com" }
 *               password: { type: string, example: "secret123" }
 *     responses:
 *       200:
 *         description: Logged in; token set in cookie and also returned in response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 token: { type: string, description: "Mobile app should save this and send it in the Bearer header" }
 *                 user: { $ref: "#/components/schemas/User" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       403:
 *         description: Account is blocked
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/ErrorResponse" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/login", loginUser);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Log out (clears token cookie)
 *     security: []
 *     responses:
 *       200:
 *         description: Logged out
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/SuccessResponse" }
 */
router.post("/logout", logoutUser);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Details of the currently logged-in user
 *     responses:
 *       200:
 *         description: Logged-in user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 user: { $ref: "#/components/schemas/User" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 */
router.get("/me", protect, getMe);

/**
 * @openapi
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request a password reset link
 *     description: The response is always generic so account existence is not leaked. In development mode, if SMTP is not configured, devResetUrl is also included in the response.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [emailOrUsername]
 *             properties:
 *               emailOrUsername: { type: string, example: "ali@example.com" }
 *     responses:
 *       200:
 *         description: Generic response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 devResetUrl: { type: string, description: "Development mode only" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/forgot-password", forgotPassword);

/**
 * @openapi
 * /auth/reset-password/{token}:
 *   put:
 *     tags: [Auth]
 *     summary: Set a new password using a reset token
 *     security: []
 *     parameters:
 *       - name: token
 *         in: path
 *         required: true
 *         description: Reset token from the email link (valid for 15 minutes)
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [password]
 *             properties:
 *               password: { type: string, minLength: 6, example: "newsecret123" }
 *     responses:
 *       200:
 *         description: Password changed; login cookie set and token also returned in response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 token: { type: string, description: "Mobile app should save this and send it in the Bearer header" }
 *                 user: { $ref: "#/components/schemas/User" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/reset-password/:token", resetPassword);

module.exports = router;
