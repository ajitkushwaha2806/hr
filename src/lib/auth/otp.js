import crypto from "crypto";
import nodemailer from "nodemailer";

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(code) {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET || "hrbook_otp_secret")
    .update(String(code).trim())
    .digest("hex");
}

function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    service: process.env.SMTP_SERVICE || "gmail",
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: { user, pass },
  });
}

export async function sendAuthOtpEmail({ to, code, purpose = "LOGIN", userName = "" }) {
  const transporter = createTransporter();
  if (!transporter) {
    throw new Error("SMTP email configuration is missing");
  }

  const titleMap = {
    LOGIN: "Your HrBook.in Sign-In Code",
    REGISTER: "Verify Your HrBook.in Account",
    RESET_PASSWORD: "Reset Your HrBook.in Password",
  };
  const subtitleMap = {
    LOGIN: "Use the 6-digit verification code below to sign in to your workspace.",
    REGISTER: "Enter the 6-digit code below to verify your email and complete registration.",
    RESET_PASSWORD: "Enter the 6-digit code below to reset your HrBook.in password.",
  };

  const subject = `${code} — ${titleMap[purpose] || titleMap.LOGIN}`;
  const greeting = userName ? `Hi ${userName},` : "Hi there,";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
      <div style="border-bottom: 2px solid #ec694b; padding-bottom: 12px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #ec694b; font-size: 18px;">HrBook.in</h2>
      </div>
      <p style="margin: 0 0 12px; color: #111827; font-size: 14px;">${greeting}</p>
      <p style="margin: 0 0 20px; color: #4b5563; font-size: 14px; line-height: 1.5;">
        ${subtitleMap[purpose] || subtitleMap.LOGIN}
      </p>
      <div style="background: #fff4f1; border: 1px solid #fbd2c8; border-radius: 8px; padding: 16px; text-align: center; margin-bottom: 20px;">
        <span style="font-family: monospace; font-size: 30px; font-weight: 700; letter-spacing: 6px; color: #d45134;">
          ${code}
        </span>
      </div>
      <p style="margin: 0; color: #6b7280; font-size: 12px;">
        This code expires in <strong>10 minutes</strong>. If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
    text: `${greeting}\n\n${subtitleMap[purpose] || subtitleMap.LOGIN}\n\nYour code: ${code}\n\nThis code expires in 10 minutes.`,
  });
}

export async function sendOrganizationInviteEmail({
  to,
  organizationName,
  role = "org:member",
  invitedByName = "Admin",
  inviteUrl,
}) {
  const transporter = createTransporter();
  if (!transporter) {
    throw new Error("SMTP email configuration is missing");
  }

  const roleLabel = role === "org:admin" ? "Administrator" : "Team Member";
  const subject = `You're invited to join ${organizationName} on HrBook.in`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
      <div style="border-bottom: 2px solid #ec694b; padding-bottom: 12px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #ec694b; font-size: 18px;">HrBook.in</h2>
      </div>
      <p style="margin: 0 0 12px; color: #111827; font-size: 15px; font-weight: 600;">
        Join ${organizationName}
      </p>
      <p style="margin: 0 0 18px; color: #4b5563; font-size: 14px; line-height: 1.55;">
        <strong>${invitedByName}</strong> has invited you to join <strong>${organizationName}</strong> as a <strong>${roleLabel}</strong>.
      </p>
      <div style="text-align: center; margin: 24px 0;">
        <a href="${inviteUrl}" style="display: inline-block; background: #ec694b; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 24px; border-radius: 6px;">
          Accept Invitation &amp; Register
        </a>
      </div>
      <p style="margin: 0 0 8px; color: #6b7280; font-size: 12px;">
        Or copy and open this link in your browser:
      </p>
      <p style="margin: 0 0 16px; color: #374151; font-size: 12px; word-break: break-all;">
        ${inviteUrl}
      </p>
      <p style="margin: 0; color: #6b7280; font-size: 11px;">
        This invitation expires in 7 days.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
    text: `${invitedByName} invited you to join ${organizationName} as ${roleLabel} on HrBook.in.\n\nOpen this link to accept and register:\n${inviteUrl}\n\nThis invitation expires in 7 days.`,
  });
}
