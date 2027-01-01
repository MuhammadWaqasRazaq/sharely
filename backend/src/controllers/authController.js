const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { getTokenCookieOptions } = require("../utils/cookieOptions");
const { sendEmail, isEmailConfigured } = require("../utils/sendEmail");

// This function sends the user's safe information to the frontend.
// Never send the password to the frontend, so it is deliberately excluded here.
// The token is also included in the response so the mobile app can save it and
// send it with every request as the "Authorization: Bearer <token>" header.
function sendUser(res, statusCode, user, message, token) {
  return res.status(statusCode).json({
    success: true,
    message,
    ...(token ? { token } : {}),
    user: {
      _id: user._id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      profilePic: user.profilePic,
      bio: user.bio,
      role: user.role,
      isVerified: user.isVerified,
      // `following` is needed by the Reels page to show Follow/Following state.
      following: user.following,
    },
  });
}

// POST /api/auth/register
// Creates a new account: first checks that the email/username doesn't already exist,
// then hashes the password, saves the user, and logs them in.
async function registerUser(req, res) {
  try {
    const { fullName, username, email, password } = req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long" });
    }

    const normalizedUsername = String(username).trim().toLowerCase();
    if (normalizedUsername.length < 3 || normalizedUsername.length > 15) {
      return res.status(400).json({
        success: false,
        message: "Username must be between 3 and 15 characters long",
      });
    }

    if (!/^[a-z0-9._]+$/.test(normalizedUsername)) {
      return res.status(400).json({
        success: false,
        message: "Username can only contain letters, numbers, dots and underscores",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userExists = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });
    if (userExists) {
      return res.status(400).json({ success: false, message: "Email or username already exists" });
    }

    // We don't save the password directly; we hash it with bcrypt.
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName,
      username: normalizedUsername,
      email: normalizedEmail,
      password: hashedPassword,
    });

    const token = generateToken(user._id, res);
    return sendUser(res, 201, user, "Account created successfully and logged in", token);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/auth/login
// Checks the email and password and logs the user in.
// A blocked user cannot log in; this is part of admin control.
async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are both required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: "Email not found" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ success: false, message: "Email or password is incorrect" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Your account is blocked" });
    }

    const token = generateToken(user._id, res);
    return sendUser(res, 200, user, "Login successful", token);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/auth/logout
// Clears the token stored in the cookie, which logs the user out.
function logoutUser(req, res) {
  res.clearCookie("token", getTokenCookieOptions());
  return res.status(200).json({ success: true, message: "Logout successful" });
}

// GET /api/auth/me
// Sends the information of the currently logged-in user.
// On page refresh, the frontend uses this to find out whether the user is logged in.
// This route passes through the protect middleware, so req.user is already available.
function getMe(req, res) {
  return sendUser(res, 200, req.user, "Logged in user");
}

// POST /api/auth/forgot-password
// The user provides their email or username, and we send them a password reset link.
// The response is always the same (generic), whether the account exists or not,
// so that nobody can find out which email is registered on Sharely.
async function forgotPassword(req, res) {
  // Generic response: the user gets this same message whether the account exists or not.
  const genericMessage =
    "if account exists, password reset link sent to your email. if you don't see it, check spam folder or try again after 5 minutes.";

  try {
    const { emailOrUsername } = req.body;
    if (!emailOrUsername) {
      return res.status(400).json({ success: false, message: "Email or username is required" });
    }

    const value = String(emailOrUsername).trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: value }, { username: value }] });

    // Account not found: still the same generic response, no hint.
    if (!user) {
      return res.status(200).json({ success: true, message: genericMessage });
    }

    // Rate limit: a user cannot make another reset request within 5 minutes.
    // This prevents someone from repeatedly sending reset emails to another person's inbox.
    const fiveMinutes = 5 * 60 * 1000;
    if (user.lastResetRequest && Date.now() - user.lastResetRequest.getTime() < fiveMinutes) {
      return res.status(200).json({ success: true, message: genericMessage });
    }

    // The actual token is randomly generated, and this is what goes in the link.
    const resetToken = crypto.randomBytes(32).toString("hex");

    // The database stores only the SHA-256 hash of the token, not the actual token.
    // The link is valid for 15 minutes and expires after that.
    user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    user.lastResetRequest = Date.now();
    await user.save();

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    const emailText =
      `Assalam o Alaikum ${user.fullName},\n\n` +
      `you have requested to reset your password.\n` +
      `Click on the link below to create a new password (the link is valid for 15 minutes):\n\n` +
      `${resetUrl}\n\n` +
      `If you did not request this, please ignore this email, and your password will remain unchanged.`;
    const emailHtml =
      `<p>Assalam o Alaikum ${user.fullName},</p>` +
      `<p>You have requested to reset your password.</p>` +
      `<p><a href="${resetUrl}">Click here to create a new password</a> (link is valid for 15 minutes)</p>` +
      `<p>If you did not request this, please ignore this email, and your password will remain unchanged.</p>`;

    // Try to send the email. Even if the email fails, the generic response is still returned;
    // the actual error is only shown in the server console.
    let emailSent = false;
    try {
      emailSent = await sendEmail({
        to: user.email,
        subject: "Sharely password reset",
        text: emailText,
        html: emailHtml,
      });
    } catch (emailError) {
      console.error("Reset email could not be sent:", emailError.message);
    }

    const response = { success: true, message: genericMessage };

    // In development mode, if SMTP is not set, the reset link is printed to the console
    // and also returned in the response for learning/testing.
    // This never happens in production; there the link only goes in the email.
    if (!emailSent && !isEmailConfigured() && process.env.NODE_ENV === "development") {
      console.log("DEV MODE reset link (SMTP not set):", resetUrl);
      response.devResetUrl = resetUrl;
    }

    return res.status(200).json(response);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/auth/reset-password/:token
// Verifies the token from the email link, sets a new password,
// and then logs the user in directly (JWT cookie).
async function resetPassword(req, res) {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long" });
    }

    // Hash the token from the link and match it against the hash in the database.
    // Expiry is also checked: if the link is older than 15 minutes, it won't work.
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or has expired.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Your account has been blocked by an administrator." });
    }

    // Hash the new password with bcrypt and save it, and clear the token
    // so that the same link cannot be used again.
    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = "";
    user.resetPasswordExpire = null;
    user.lastResetRequest = null;
    await user.save();

    const token = generateToken(user._id, res);
    return sendUser(res, 200, user, "Password reset successful and logged in", token);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = { registerUser, loginUser, logoutUser, getMe, forgotPassword, resetPassword };
