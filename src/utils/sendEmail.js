/**
 * Send English OTP emails via Gmail SMTP (nodemailer) or Resend.
 * Prefer SMTP_USER + SMTP_PASS (Gmail App Password) for reliable delivery to any inbox.
 */

import nodemailer from "nodemailer";

const subject = "Your login verification code";

function buildBodies(code) {
  const text = [
    "Hello,",
    "",
    `Your verification code is: ${code}`,
    "",
    "This code expires in 10 minutes.",
    "If you did not request this, you can ignore this email.",
    "",
    "LinkedIn Clone",
  ].join("\n");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Verification code</title></head>
<body style="font-family: Arial, sans-serif; color: #111; line-height: 1.5;">
  <p>Hello,</p>
  <p>Your verification code is:</p>
  <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${code}</p>
  <p>This code expires in 10 minutes.</p>
  <p>If you did not request this, you can ignore this email.</p>
  <p>LinkedIn Clone</p>
</body>
</html>`.trim();

  return { text, html };
}

export function isEmailConfigured() {
  const hasSmtp =
    Boolean(process.env.SMTP_USER?.trim()) &&
    Boolean(process.env.SMTP_PASS?.trim());
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  return hasSmtp || hasResend;
}

async function sendViaSmtp(to, code) {
  const user = process.env.SMTP_USER.trim();
  const pass = process.env.SMTP_PASS.trim();
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const from =
    process.env.EMAIL_FROM?.trim() || `LinkedIn Clone <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const { text, html } = buildBodies(code);

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    headers: { "Content-Language": "en" },
  });
}

async function sendViaResend(to, code) {
  const apiKey = process.env.RESEND_API_KEY.trim();
  const from =
    process.env.EMAIL_FROM?.trim() ||
    "LinkedIn Clone <onboarding@resend.dev>";
  const { text, html } = buildBodies(code);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      html,
      headers: { "Content-Language": "en" },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error("[email] Resend error:", response.status, body);
    const err = new Error("Failed to send verification email via Resend");
    err.code = "EMAIL_SEND_FAILED";
    throw err;
  }
}

export async function sendOtpEmail(to, code) {
  if (!isEmailConfigured()) {
    const err = new Error(
      "Email is not configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) in backend/.env"
    );
    err.code = "EMAIL_NOT_CONFIGURED";
    throw err;
  }

  try {
    if (process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) {
      await sendViaSmtp(to, code);
      console.log(`[email] OTP sent via SMTP to ${to}`);
      return { provider: "smtp" };
    }

    await sendViaResend(to, code);
    console.log(`[email] OTP sent via Resend to ${to}`);
    return { provider: "resend" };
  } catch (err) {
    if (!err.code) err.code = "EMAIL_SEND_FAILED";
    throw err;
  }
}
