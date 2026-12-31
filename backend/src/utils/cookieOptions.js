// This function returns the cookie settings for the login token.
// In production the frontend (Vercel) and backend (Render) are on different domains,
// so SameSite=None + Secure is needed to send the cookie on cross-site requests.
function getTokenCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: isProduction ? "none" : "lax",
    secure: isProduction,
    path: "/",
  };
}

module.exports = { getTokenCookieOptions };
