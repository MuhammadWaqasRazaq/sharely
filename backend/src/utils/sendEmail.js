const nodemailer = require("nodemailer");

// Yeh function check karta hai ke .env mein email (SMTP) ki settings di hui hain ya nahi.
// Chaaron cheezain hon to hi asal email bheji ja sakti hai.
function isEmailConfigured() {
  return Boolean(
    process.env.EMAIL_HOST &&
      process.env.EMAIL_PORT &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS
  );
}

// Yeh function nodemailer se aik email bhejta hai.
// Settings .env se aati hain, code mein password kabhi nahi likhte.
// Agar SMTP set nahi hai to yeh function email nahi bhejta aur false wapis karta hai,
// phir controller development mode mein reset link console par print kar deta hai.
async function sendEmail({ to, subject, text, html }) {
  if (!isEmailConfigured()) {
    return false;
  }

  // Transporter woh "postman" hai jo email server se connect karke email pohanchata hai.
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    // Port 465 par secure connection hota hai, 587 par aam tor par nahi.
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
