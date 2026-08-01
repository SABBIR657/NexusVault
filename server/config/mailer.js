const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendLowStockEmail(flaggedItems) {
  if (!process.env.ALERT_EMAIL_TO) {
    console.log("[mailer] ALERT_EMAIL_TO not set — skipping email send");
    return;
  }

  const listHtml = flaggedItems
    .map((i) => `<li>${i.sku} — ${i.name}: <strong>${i.quantity}</strong> in stock (reorder point ${i.reorderPoint})</li>`)
    .join("");

  await transporter.sendMail({
    from: `"AIMS Alerts" <${process.env.SMTP_USER}>`,
    to: process.env.ALERT_EMAIL_TO,
    subject: `Low Stock Alert — ${flaggedItems.length} product(s) need attention`,
    html: `<p>The following products are at or below their reorder point:</p><ul>${listHtml}</ul>`,
  });
}

module.exports = { sendLowStockEmail };