import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/api/helpers/auth";
import dbConnect from "@/lib/db";
import Organization from "@/models/Organization";
import User from "@/models/User";
import { syncUserMemberships } from "@/lib/auth/membership";
import { attachSessionCookie } from "@/lib/auth/session";
import { withErrorHandler, NotFoundError, BadRequestError, ForbiddenError } from "@/lib/api/response-handler";

export const POST = withErrorHandler(async (req) => {
  const { userId, dbUserId } = await getAuthContext();

  await dbConnect();
  const body = await req.json();
  const orgId = String(body?.orgId || "").trim();
  if (!orgId) {
    throw new BadRequestError("Organization ID is required");
  }

  const org = await Organization.findOne({ orgId, isActive: { $ne: false } }).lean();
  if (!org) {
    throw new NotFoundError("Organization not found");
  }

  const dbUser = await User.findOne({
    $or: [...(dbUserId ? [{ _id: dbUserId }] : []), { clerkId: userId }],
  });

  if (!dbUser) {
    throw new NotFoundError("User not found");
  }

  await syncUserMemberships(dbUser);

  const isThunderAdmin = dbUser.role === "thunder-admin";
  const targetMembership = (dbUser.memberships || []).find(
    (m) => m.organizationId === orgId
  );

  if (!isThunderAdmin && !targetMembership) {
    throw new ForbiddenError("You are not a member of this organization");
  }

  dbUser.organizationId = orgId;
  if (!isThunderAdmin && targetMembership) {
    dbUser.role = targetMembership.role;
    dbUser.employeeProfile = targetMembership.employeeProfile || null;
    dbUser.isOnboarded =
      targetMembership.role === "org:admin"
        ? true
        : Boolean(targetMembership.employeeProfile);
  } else {
    dbUser.employeeProfile = targetMembership?.employeeProfile || null;
    dbUser.isOnboarded = true;
  }

  await dbUser.save();

  const res = NextResponse.json({
    success: true,
    message: `Switched to ${org.name}`,
    data: {
      ...org,
      role: isThunderAdmin ? "thunder-admin" : targetMembership.role,
      membership: targetMembership || { organizationId: orgId, role: "thunder-admin" },
    },
  });

  await attachSessionCookie(res, dbUser);
  return res;
});

