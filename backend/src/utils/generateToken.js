const jwt = require("jsonwebtoken");

// Yeh function user ke liye JWT token banata hai aur cookie mein bhejta hai.
// Token ka matlab hai: "yeh user login hai" is baat ka digital saboot.
// Cookie httpOnly hai, matlab browser ki JavaScript isay parh nahi sakti, yeh zyada safe hai.
function generateToken(userId, res) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 din
  });

  return token;
}

module.exports = generateToken;
