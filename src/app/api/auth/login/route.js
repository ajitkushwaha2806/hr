import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { verifyPassword } from "@/lib/auth/password";
import { attachSessionCookie } from "@/lib/auth/session";
import { syncUserMemberships, acceptOrganizationInvite } from "@/lib/auth/membership";
import { withErrorHandler, BadRequestError, UnauthorizedError } from "@/lib/api/response-handler";

export const POST = withErrorHandler(async (req) => {
  await dbConnect();
  const body = await req.json();
  const email = String(body?.email || "").toLowerCase().trim();
  const password = String(body?.password || "");

  if (!email || !password) {
    throw new BadRequestError("Email and password are required");
  }

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  if (!user.passwordHash) {
    throw new BadRequestError(
      "This account doesn't have a password yet. Sign in with OTP or Google, or use Forgot Password to set one."
    );
  }

  const isMatch = await verifyPassword(user.passwordHash, password);
  if (!isMatch) {
    throw new UnauthorizedError("Invalid email or password");
  }

  user.lastLoginAt = new Date();
  if (!user.clerkId) {
    user.clerkId = String(user._id);
  }
  await user.save();

  await syncUserMemberships(user);
  if (body?.inviteToken) {
    await acceptOrganizationInvite(user, body.inviteToken);
  }

  const res = NextResponse.json({
    success: true,
    message: "Signed in successfully",
    user: {
      id: user.clerkId || String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    },
  });

  return attachSessionCookie(res, user);
});

