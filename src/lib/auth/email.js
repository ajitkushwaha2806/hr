import crypto from "crypto";
import nodemailer from "nodemailer";

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtpCode(code) {
  return crypto.createHash("sha256").update(String(code).trim()).digest("hex");
}

function createTransporter() {
  return nodemailer.createTransport({
    service: process.env.SMTP_SERVICE || "gmail",
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE !== "false",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendAuthOtpEmail({ to, code, purpose = "LOGIN", userName = "" }) {
  const transporter = createTransporter();

  const purposeText =
    purpose === "RESET_PASSWORD"
      ? "Reset Your Password"
      : purpose === "REGISTER"
        ? "Verify Your Email"
        : "Sign In Verification Code";

  const subject = `${code} is your HrBook.in ${purpose === "RESET_PASSWORD" ? "password reset" : "login"} code`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 8px;">
      <div style="border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #059669; font-size: 18px;">HrBook.in</h2>
        <p style="margin: 4px 0 0; color: #71717a; font-size: 12px;">${purposeText}</p>
      </div>
      <p style="margin: 0 0 12px; color: #18181b; font-size: 14px;">
        Hi${userName ? ` ${userName}` : ""},
      </p>
      <p style="margin: 0 0 18px; color: #3f3f46; font-size: 13px; line-height: 1.5;">
        Use the 6-digit verification code below to ${purpose === "RESET_PASSWORD" ? "reset your password" : "sign in to your HrBook.in account"}. This code expires in <strong>10 minutes</strong>.
      </p>
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; text-align: center; margin-bottom: 18px;">
        <span style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #059669; font-family: monospace;">${code}</span>
      </div>
      <p style="margin: 0; color: #71717a; font-size: 11px;">
        If you didn't request this code, you can safely ignore this email.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
  });
}
