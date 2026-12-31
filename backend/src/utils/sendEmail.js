const nodemailer = require("nodemailer");

// This function checks whether the email (SMTP) settings are provided in .env.
// A real email can only be sent if all four values are present.
function isEmailConfigured() {
  return Boolean(
    process.env.EMAIL_HOST &&
      process.env.EMAIL_PORT &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS
  );
}

// This function sends an email using nodemailer.
// Settings come from .env; we never hardcode the password in the code.
// If SMTP is not configured, this function does not send an email and returns false,
// and then the controller prints the reset link to the console in development mode.
async function sendEmail({ to, subject, text, html }) {
  if (!isEmailConfigured()) {
    return false;
  }

  // The transporter is the "postman" that connects to the email server and delivers the email.
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    // Port 465 uses a secure connection; port 587 usually does not.
    secure: Number(process.env.EMAIL_PORT) === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    text,
    html,
  });

  return true;
}

module.exports = { sendEmail, isEmailConfigured };
