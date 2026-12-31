const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Extracts the login token from the request.
// The mobile app sends the token in the "Authorization: Bearer <token>" header,
// while the browser sends the same token via an httpOnly cookie, so both are supported.
function getTokenFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return req.cookies ? req.cookies.token : null;
}

// This middleware runs before every protected route.
// It checks the token in the header or cookie; if valid, it puts the user in req.user
// so that the next function knows which user the request belongs to.
async function protect(req, res, next) {
  try {
    const token = getTokenFromRequest(req);

    if (!token) {
      return res.status(401).json({ success: false, message: "Please login first" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: "Your account is blocked" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Token is invalid or expired" });
  }
}

// This middleware only lets admins through.
// It will be applied after protect on all admin dashboard APIs.
function adminOnly(req, res, next) {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  return res.status(403).json({ success: false, message: "You are not authorized to access this resource" });
}

module.exports = { protect, adminOnly };
