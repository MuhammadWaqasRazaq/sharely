const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { sendEmail, isEmailConfigured } = require("../utils/sendEmail");

// Yeh function frontend ko user ki safe maloomat bhejta hai.
// Password kabhi frontend ko nahi bhejna, is liye yahan alag se chuna hai.
function sendUser(res, statusCode, user, message) {
  return res.status(statusCode).json({
    success: true,
    message,
    user: {
      _id: user._id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      profilePic: user.profilePic,
      bio: user.bio,
      role: user.role,
      isVerified: user.isVerified,
      followers: user.followers,
      following: user.following,
    },
  });
}

// POST /api/auth/register
// Naya account banata hai: pehle check karta hai ke email/username pehle se to nahi,
// phir password ko hash (chupa hua) karke user save karta hai aur login kar deta hai.
async function registerUser(req, res) {
  try {
    const { fullName, username, email, password } = req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({ success: false, message: "Saari fields bharna zaroori hai" });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password kam se kam 6 characters ka ho" });
    }

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ success: false, message: "Email ya username pehle se use ho raha hai" });
    }

    // Password ko seedha save nahi karte, bcrypt se hash karte hain.
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName,
      username,
      email,
      password: hashedPassword,
    });

    generateToken(user._id, res);
    return sendUser(res, 201, user, "Account ban gaya, Sharely mein khush amdeed");
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/auth/login
// Email aur password check karke user ko login karta hai.
// Blocked user login nahi kar sakta, yeh admin control ka hissa hai.
async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email aur password dono chahiye" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ success: false, message: "Email ya password ghalat hai" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ success: false, message: "Email ya password ghalat hai" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Tumhara account admin ne block kar diya hai" });
    }

    generateToken(user._id, res);
    return sendUser(res, 200, user, "Login ho gaya");
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/auth/logout
// Cookie mein para token khatam kar deta hai, is se user logout ho jata hai.
function logoutUser(req, res) {
  res.cookie("token", "", { httpOnly: true, maxAge: 0 });
  return res.status(200).json({ success: true, message: "Logout ho gaya" });
}

// GET /api/auth/me
// Jo user is waqt login hai, uski maloomat bhejta hai.
// Frontend page refresh par is se pata lagata hai ke user login hai ya nahi.
// Yeh route protect middleware se guzar kar aata hai, is liye req.user pehle se mojood hai.
function getMe(req, res) {
  return sendUser(res, 200, req.user, "Logged in user");
}

// POST /api/auth/forgot-password
// User apna email ya username deta hai, hum usay password reset ka link bhejte hain.
// Jawab hamesha aik jaisa (generic) hota hai, chahe account ho ya na ho,
// taake koi yeh pata na laga sake ke kaun sa email Sharely par registered hai.
async function forgotPassword(req, res) {
  // Generic jawab: account ho ya na ho, user ko yahi message milta hai.
  const genericMessage =
    "Agar is email/username par account hai to password reset ka link bhej diya gaya hai. Apna inbox check karo.";

  try {
    const { emailOrUsername } = req.body;
    if (!emailOrUsername) {
      return res.status(400).json({ success: false, message: "Email ya username likhna zaroori hai" });
    }

    const value = String(emailOrUsername).trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: value }, { username: value }] });

    // Account nahi mila: phir bhi wahi generic jawab, koi hint nahi.
    if (!user) {
      return res.status(200).json({ success: true, message: genericMessage });
    }

    // Rate limit: aik user 5 minute mein dobara reset request nahi kar sakta.
    // Is se koi kisi ke inbox mein baar baar reset emails nahi bhej sakta.
    const fiveMinutes = 5 * 60 * 1000;
    if (user.lastResetRequest && Date.now() - user.lastResetRequest.getTime() < fiveMinutes) {
      return res.status(200).json({ success: true, message: genericMessage });
    }

    // Asal token random banta hai, yahi link mein jata hai.
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Database mein asal token nahi, sirf uska SHA-256 hash save hota hai.
    // Link 15 minute ke liye valid hai, us ke baad expire ho jata hai.
    user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    user.lastResetRequest = Date.now();
    await user.save();

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    const emailText =
      `Assalam o Alaikum ${user.fullName},\n\n` +
      `Tum ne Sharely ka password reset karne ki request ki hai.\n` +
      `Naya password banane ke liye is link par click karo (link sirf 15 minute valid hai):\n\n` +
      `${resetUrl}\n\n` +
      `Agar yeh request tum ne nahi ki to is email ko ignore kar do, tumhara password nahi badlega.`;
    const emailHtml =
      `<p>Assalam o Alaikum ${user.fullName},</p>` +
      `<p>Tum ne Sharely ka password reset karne ki request ki hai.</p>` +
      `<p><a href="${resetUrl}">Naya password banane ke liye yahan click karo</a> (link sirf 15 minute valid hai)</p>` +
      `<p>Agar yeh request tum ne nahi ki to is email ko ignore kar do, tumhara password nahi badlega.</p>`;

    // Email bhejne ki koshish karo. Email fail ho jaye to bhi generic jawab hi jata hai,
    // asal ghalti sirf server console mein dikhti hai.
    let emailSent = false;
    try {
      emailSent = await sendEmail({
        to: user.email,
        subject: "Sharely password reset",
        text: emailText,
        html: emailHtml,
      });
    } catch (emailError) {
      console.error("Reset email nahi bheji ja saki:", emailError.message);
    }

    const response = { success: true, message: genericMessage };

    // Development mode mein SMTP set na ho to seekhne/test karne ke liye
    // reset link console par print hota hai aur response mein bhi milta hai.
    // Production mein yeh kabhi nahi hota, wahan link sirf email mein jata hai.
    if (!emailSent && !isEmailConfigured() && process.env.NODE_ENV === "development") {
      console.log("DEV MODE reset link (SMTP set nahi hai):", resetUrl);
      response.devResetUrl = resetUrl;
    }

    return res.status(200).json(response);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/auth/reset-password/:token
// Email walay link se aaya token check karke naya password set karta hai,
// phir user ko seedha login bhi kar deta hai (JWT cookie).
async function resetPassword(req, res) {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: "Password kam se kam 6 characters ka ho" });
    }

    // Link walay token ka hash banao aur database walay hash se milao.
    // Saath expiry bhi check hoti hai: link 15 minute se purana ho to nahi chalega.
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset link ghalat hai ya expire ho gaya hai. Dobara forgot password se naya link mangwao.",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Tumhara account admin ne block kar diya hai" });
    }

    // Naya password bcrypt hash karke save karo, aur token saaf kar do
    // taake wahi link dobara use na ho sake.
    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = "";
    user.resetPasswordExpire = null;
    user.lastResetRequest = null;
    await user.save();

    generateToken(user._id, res);
    return sendUser(res, 200, user, "Password badal gaya, tum login ho gaye ho");
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = { registerUser, loginUser, logoutUser, getMe, forgotPassword, resetPassword };
