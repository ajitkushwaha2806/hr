import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Employee from "@/models/Employee";
import AuthOtp from "@/models/AuthOtp";
import { hashPassword } from "@/lib/auth/password";
import { hashOtpCode } from "@/lib/auth/otp";
import { attachSessionCookie } from "@/lib/auth/session";
import { syncUserMemberships, acceptOrganizationInvite } from "@/lib/auth/membership";
import { withErrorHandler, BadRequestError } from "@/lib/api/response-handler";

export const POST = withErrorHandler(async (req) => {
  await dbConnect();
  const body = await req.json();

  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").toLowerCase().trim();
  const password = String(body?.password || "");
  const otp = String(body?.otp || "").trim();

  if (name.length < 2) {
    throw new BadRequestError("Please enter your full name");
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestError("Please enter a valid email address");
  }
  if (password.length < 6) {
    throw new BadRequestError("Password must be at least 6 characters long");
  }
  if (!/^\d{6}$/.test(otp)) {
    throw new BadRequestError("Email verification is required. Please enter the 6-digit OTP sent to your email.");
  }

  const otpRecord = await AuthOtp.findOne({
    email,
    purpose: "REGISTER",
    used: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!otpRecord) {
    throw new BadRequestError("Verification code expired or not found. Please request a new one.");
  }

  if (otpRecord.attempts >= 5) {
    otpRecord.used = true;
    await otpRecord.save();
    throw new BadRequestError("Too many failed attempts. Please request a new code.");
  }

  if (otpRecord.codeHash !== hashOtpCode(otp)) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new BadRequestError("Invalid verification code. Please check and try again.");
  }

  const existing = await User.findOne({ email }).select("+passwordHash");
  if (existing?.passwordHash) {
    throw new BadRequestError("An account with this email already exists. Please sign in.");
  }

  otpRecord.used = true;
  await otpRecord.save();

  const passwordHash = await hashPassword(password);
  const emp = await Employee.findOne({ email }).select("_id organizationId role").lean();

  let user;
  if (!existing) {
    user = await User.create({
      name,
      email,
      passwordHash,
      emailVerified: true,
      authProviders: ["password"],
      role: emp?.role || "org:member",
      organizationId: emp?.organizationId || null,
      employeeProfile: emp?._id || null,
      isOnboarded: Boolean(emp),
    });
  } else {
    existing.name = existing.name || name;
    existing.passwordHash = passwordHash;
    existing.emailVerified = true;
    const providers = Array.isArray(existing.authProviders) ? existing.authProviders : [];
    if (!providers.includes("password")) {
      existing.authProviders = [...providers, "password"];
    }
    if (!existing.organizationId && emp?.organizationId) {
      existing.organizationId = emp.organizationId;
      existing.employeeProfile = emp._id;
      existing.isOnboarded = true;
    }
    user = await existing.save();
  }

  await syncUserMemberships(user);
  if (body?.inviteToken) {
    await acceptOrganizationInvite(user, body.inviteToken);
  }

  const res = NextResponse.json(
    {
      success: true,
      message: "Account created successfully",
      data: {
        user: {
          id: user.clerkId || String(user._id),
          email: user.email,
          name: user.name,
          role: user.role,
          organizationId: user.organizationId || null,
        },
      },
    },
    { status: 201 }
  );

  await attachSessionCookie(res, user);
  return res;
});
