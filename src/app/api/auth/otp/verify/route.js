import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Employee from "@/models/Employee";
import AuthOtp from "@/models/AuthOtp";
import { hashPassword } from "@/lib/auth/password";
import { hashOtpCode } from "@/lib/auth/otp";
import { attachSessionCookie } from "@/lib/auth/session";
import { syncUserMemberships, acceptOrganizationInvite } from "@/lib/auth/membership";
import { withErrorHandler, BadRequestError, UnauthorizedError } from "@/lib/api/response-handler";

export const POST = withErrorHandler(async (req) => {
  await dbConnect();
  const body = await req.json();

  const email = String(body?.email || "").toLowerCase().trim();
  const otp = String(body?.otp || "").trim();
  const purpose = ["LOGIN", "REGISTER", "RESET_PASSWORD"].includes(body?.purpose)
    ? body.purpose
    : "LOGIN";

  if (!email || !email.includes("@")) {
    throw new BadRequestError("Valid email address is required");
  }
  if (!/^\d{6}$/.test(otp)) {
    throw new BadRequestError("Please enter the 6-digit verification code");
  }

  const otpRecord = await AuthOtp.findOne({
    email,
    purpose,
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

  if (purpose === "REGISTER" && body?.verifyOnly === true) {
    return NextResponse.json({
      success: true,
      message: "Email verified",
      data: { verified: true, email },
    });
  }

  otpRecord.used = true;
  await otpRecord.save();

  let user = await User.findOne({ email }).select("+passwordHash");

  if (purpose === "RESET_PASSWORD") {
    const newPassword = String(body?.newPassword || "");
    if (newPassword.length < 6) {
      throw new BadRequestError("New password must be at least 6 characters long");
    }
    if (!user) {
      throw new BadRequestError("Account not found");
    }
    user.passwordHash = await hashPassword(newPassword);
    user.emailVerified = true;
    const providers = Array.isArray(user.authProviders) ? user.authProviders : [];
    if (!providers.includes("password")) {
      user.authProviders = [...providers, "password"];
    }
    await user.save();
  } else if (purpose === "REGISTER") {
    const name = String(body?.name || "").trim();
    const password = String(body?.password || "");
    if (name.length < 2) {
      throw new BadRequestError("Please enter your full name");
    }
    if (password.length < 6) {
      throw new BadRequestError("Password must be at least 6 characters long");
    }

    const passwordHash = await hashPassword(password);
    const emp = await Employee.findOne({ email }).select("_id organizationId role").lean();

    if (!user) {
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
      user.name = user.name || name;
      user.passwordHash = passwordHash;
      user.emailVerified = true;
      const providers = Array.isArray(user.authProviders) ? user.authProviders : [];
      if (!providers.includes("password")) {
        user.authProviders = [...providers, "password"];
      }
      if (!user.organizationId && emp?.organizationId) {
        user.organizationId = emp.organizationId;
        user.employeeProfile = emp._id;
        user.isOnboarded = true;
      }
      await user.save();
    }
  } else {
    // LOGIN via OTP
    const emp = await Employee.findOne({ email }).select("_id organizationId role firstName lastName name").lean();
    if (!user) {
      const empName =
        emp?.name ||
        `${emp?.firstName || ""} ${emp?.lastName || ""}`.trim() ||
        email.split("@")[0];
      user = await User.create({
        name: empName,
        email,
        emailVerified: true,
        authProviders: ["otp"],
        role: emp?.role || "org:member",
        organizationId: emp?.organizationId || null,
        employeeProfile: emp?._id || null,
        isOnboarded: Boolean(emp),
      });
    } else {
      let dirty = false;
      if (!user.emailVerified) {
        user.emailVerified = true;
        dirty = true;
      }
      const providers = Array.isArray(user.authProviders) ? user.authProviders : [];
      if (!providers.includes("otp")) {
        user.authProviders = [...providers, "otp"];
        dirty = true;
      }
      if (!user.organizationId && emp?.organizationId) {
        user.organizationId = emp.organizationId;
        user.employeeProfile = emp._id;
        user.isOnboarded = true;
        dirty = true;
      }
      if (dirty) await user.save();
    }
  }

  if (user.status === "SUSPENDED" || user.status === "INACTIVE") {
    throw new UnauthorizedError("Your account is inactive. Please contact your administrator.");
  }

  await syncUserMemberships(user);
  if (body?.inviteToken) {
    await acceptOrganizationInvite(user, body.inviteToken);
  }

  const res = NextResponse.json({
    success: true,
    message:
      purpose === "RESET_PASSWORD"
        ? "Password reset & signed in successfully"
        : purpose === "REGISTER"
          ? "Account created successfully"
          : "Signed in successfully",
    data: {
      user: {
        id: user.clerkId || String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId || null,
      },
    },
  });

  await attachSessionCookie(res, user);
  return res;
});
