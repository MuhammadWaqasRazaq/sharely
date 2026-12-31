const jwt = require("jsonwebtoken");
const { getTokenCookieOptions } = require("./cookieOptions");

// This function creates a JWT token for the user and sends it in a cookie.
// The token is digital proof that "this user is logged in".
// The cookie is httpOnly, meaning browser JavaScript cannot read it, which is safer.
function generateToken(userId, res) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("token", token, {
    ...getTokenCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return token;
}

module.exports = generateToken;
