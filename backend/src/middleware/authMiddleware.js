const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Yeh middleware har protected route se pehle chalta hai.
// Cookie mein token check karta hai, agar sahi ho to user ko req.user mein rakh deta hai,
// taake agla function jaan sakay ke request kis user ki hai.
async function protect(req, res, next) {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({ success: false, message: "Pehle login karo" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({ success: false, message: "User nahi mila, dobara login karo" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Tumhara account block hai" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Token ghalat ya expire ho gaya hai" });
  }
}

// Yeh middleware sirf admin ko aagay janay deta hai.
// Admin dashboard ki saari APIs par protect ke baad yeh lagega.
function adminOnly(req, res, next) {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  return res.status(403).json({ success: false, message: "Yeh sirf admin ke liye hai" });
}

module.exports = { protect, adminOnly };
