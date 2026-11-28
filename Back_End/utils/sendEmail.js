const nodemailer = require("nodemailer");

// Email is optional: if EMAIL_USER / EMAIL_PASS are missing, sending is skipped.
let transporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
}

async function sendEmail(to, subject, html) {
  if (!transporter) return false;
  try {
    await transporter.sendMail({
      from: `"Local Healthcare Connect" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (err) {
    console.log("Email not sent:", err.message);
    return false;
  }
}

module.exports = sendEmail;
