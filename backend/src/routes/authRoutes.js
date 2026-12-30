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
 *     summary: Naya account banayein (aur login cookie set karein)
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
 *         description: Account ban gaya, token cookie set
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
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
 *     summary: Email aur password se login karein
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
 *         description: Login ho gaya, token cookie set
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 user: { $ref: "#/components/schemas/User" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       403:
 *         description: Account blocked hai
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
 *     summary: Logout karein (token cookie clear)
 *     security: []
 *     responses:
 *       200:
 *         description: Logout ho gaya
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
 *     summary: Jo user abhi login hai uski maloomat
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
 *     summary: Password reset link mangwayein
 *     description: Jawab hamesha generic hota hai taake account existence leak na ho. Development mode mein SMTP configure na ho to response mein devResetUrl bhi aata hai.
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
 *                 devResetUrl: { type: string, description: "Sirf development mode mein" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/forgot-password", forgotPassword);

/**
 * @openapi
 * /auth/reset-password/{token}:
 *   put:
 *     tags: [Auth]
 *     summary: Reset token se naya password set karein
 *     security: []
 *     parameters:
 *       - name: token
 *         in: path
 *         required: true
 *         description: Email link wala reset token (15 minute valid)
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
 *         description: Password badal gaya, login cookie set
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 user: { $ref: "#/components/schemas/User" }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       403: { $ref: "#/components/responses/Forbidden" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.put("/reset-password/:token", resetPassword);

module.exports = router;
