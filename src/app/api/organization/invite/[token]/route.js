import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import OrganizationInvite from "@/models/OrganizationInvite";
import Organization from "@/models/Organization";
import OfficeLocation from "@/models/OfficeLocation";
import User from "@/models/User";
import { getCurrentDbUser, attachSessionCookie } from "@/lib/auth/session";
import { acceptOrganizationInvite } from "@/lib/auth/membership";
import {
  withErrorHandler,
  successResponse,
  NotFoundError,
  UnauthorizedError,
} from "@/lib/api/response-handler";

export const GET = withErrorHandler(async (_req, context) => {
  await dbConnect();
  const { token } = await context.params;

  const invite = await OrganizationInvite.findOne({ token: String(token || "").trim() }).lean();
  if (!invite) {
    throw new NotFoundError("Invitation not found or invalid");
  }

  const isExpired = invite.status === "PENDING" && new Date(invite.expiresAt) < new Date();
  const effectiveStatus = isExpired ? "EXPIRED" : invite.status;

  const [org, office] = await Promise.all([
    Organization.findOne({ orgId: invite.organizationId }).select("logo name").lean(),
    OfficeLocation.findOne({ organizationId: invite.organizationId }).select("companyLogo companyName").lean(),
  ]);

  const isDefaultLogo = (url) =>
    !url || url === "/assets/icons/logo.png" || url.includes("hrbook-logo");
  const resolvedLogo = !isDefaultLogo(org?.logo)
    ? org.logo
    : !isDefaultLogo(office?.companyLogo)
      ? office.companyLogo
      : org?.logo || office?.companyLogo || "";

  return successResponse(
    {
      token: invite.token,
      organizationId: invite.organizationId,
      organizationName: org?.name || office?.companyName || invite.organizationName,
      organizationLogo: resolvedLogo,
      email: invite.email,
      firstName: invite.firstName || "",
      lastName: invite.lastName || "",
      phone: invite.phone || "",
      role: invite.role,
      invitedByName: invite.invitedByName,
      status: effectiveStatus,
      expiresAt: invite.expiresAt,
    },
    "Invitation retrieved"
  );
});

export const POST = withErrorHandler(async (_req, context) => {
  await dbConnect();
  const { token } = await context.params;
  const currentUser = await getCurrentDbUser();

  if (!currentUser) {
    throw new UnauthorizedError("Please sign in or create an account to accept this invitation");
  }

  const dbUser = await User.findById(currentUser.dbUserId);
  if (!dbUser) {
    throw new UnauthorizedError("User account not found");
  }

  const { user, invite } = await acceptOrganizationInvite(dbUser, token);

  const res = NextResponse.json({
    success: true,
    message: `Joined ${invite.organizationName} successfully`,
    data: {
      organizationId: invite.organizationId,
      organizationName: invite.organizationName,
      role: invite.role,
      user: {
        id: user.clerkId || String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
      },
    },
  });

  await attachSessionCookie(res, user);
  return res;
});
