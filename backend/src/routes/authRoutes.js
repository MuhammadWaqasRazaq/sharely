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

// Har line aik API ka rasta hai: URL aaye to kaun sa function chalega.
// /me par protect laga hai, matlab sirf login user hi isay use kar sakta hai.
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser);
router.get("/me", protect, getMe);

// Forgot password: pehle email par reset link mangwao,
// phir us link walay token se naya password set karo.
router.post("/forgot-password", forgotPassword);
router.put("/reset-password/:token", resetPassword);

module.exports = router;
