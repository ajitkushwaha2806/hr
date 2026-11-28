import crypto from "crypto";
import dbConnect from "@/lib/db";
import Organization from "@/models/Organization";
import OrganizationInvite from "@/models/OrganizationInvite";
import { sendOrganizationInviteEmail } from "@/lib/auth/otp";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import {
  withErrorHandler,
  successResponse,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "@/lib/api/response-handler";

export const GET = withErrorHandler(async (req) => {
  await dbConnect();
  const { orgId, orgRole } = await getAuthContext();
  const authUser = await getAuthUser();
  const roleContext = await getUserRoleContext(authUser, orgId, orgRole);

  if (!roleContext.isAdmin || !orgId) {
    throw new ForbiddenError("Only Administrators can view organization invitations");
  }

  const reqUrl = new URL(req.url);
  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_APP ||
    reqUrl.origin ||
    "http://localhost:3000"
  ).replace(/\/$/, "");

  const invites = await OrganizationInvite.find({
    organizationId: orgId,
  })
    .sort({ createdAt: -1 })
    .lean();

  const now = new Date();
  const formatted = invites.map((inv) => {
    const isExpired = inv.status === "PENDING" && new Date(inv.expiresAt) < now;
    const status = isExpired ? "EXPIRED" : inv.status;
    return {
      ...inv,
      status,
      inviteUrl: status === "PENDING" ? `${baseUrl}/invite/${inv.token}` : null,
    };
  });

  return successResponse(formatted, "Invitations fetched successfully");
});

export const DELETE = withErrorHandler(async (req) => {
  await dbConnect();
  const { orgId, orgRole } = await getAuthContext();
  const authUser = await getAuthUser();
  const roleContext = await getUserRoleContext(authUser, orgId, orgRole);

  if (!roleContext.isAdmin || !orgId) {
    throw new ForbiddenError("Only Administrators can revoke invitations");
  }

  const { searchParams } = new URL(req.url);
  const inviteId = searchParams.get("id");
  if (!inviteId) {
    throw new BadRequestError("Invitation ID is required");
  }

  const updated = await OrganizationInvite.findOneAndUpdate(
    { _id: inviteId, organizationId: orgId, status: "PENDING" },
    { $set: { status: "REVOKED" } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new NotFoundError("Pending invitation not found");
  }

  return successResponse(updated, "Invitation revoked");
});

export const POST = withErrorHandler(async (req) => {
  await dbConnect();
  const { orgId, orgRole, user } = await getAuthContext();
  const authUser = await getAuthUser();
  const roleContext = await getUserRoleContext(authUser, orgId, orgRole);

  if (!roleContext.isAdmin || !orgId) {
    throw new ForbiddenError("Only Administrators can invite members to this organization");
  }

  const body = await req.json();
  const email = String(body?.email || "").toLowerCase().trim();
  const firstName = String(body?.firstName || "").trim();
  const lastName = String(body?.lastName || "").trim();
  const phone = String(body?.phone || "").trim();
  const role = body?.role === "org:admin" ? "org:admin" : "org:member";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestError("Please enter a valid email address");
  }

  let org = await Organization.findOne({ orgId, isActive: { $ne: false } }).lean();
  if (!org && orgId === "default_org") {
    org = { orgId: "default_org", name: "HrBook.in Organization" };
  }
  if (!org) {
    throw new NotFoundError("Organization not found");
  }

  await OrganizationInvite.updateMany(
    { organizationId: orgId, email, status: "PENDING" },
    { $set: { status: "REVOKED" } }
  );

  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const reqUrl = new URL(req.url);
  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_APP ||
    reqUrl.origin ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const inviteUrl = `${baseUrl}/invite/${token}`;

  const invite = await OrganizationInvite.create({
    token,
    organizationId: orgId,
    organizationName: org.name,
    email,
    firstName,
    lastName,
    phone,
    role,
    invitedBy: user?.id || null,
    invitedByName: user?.name || "Admin",
    status: "PENDING",
    expiresAt,
  });

  let emailSent = false;
  try {
    await sendOrganizationInviteEmail({
      to: email,
      organizationName: org.name,
      role,
      invitedByName: user?.name || "Admin",
      inviteUrl,
    });
    emailSent = true;
  } catch (err) {
    console.warn("Invite email dispatch skipped/failed:", err?.message);
  }

  return successResponse(
    {
      ...invite.toObject(),
      inviteUrl,
      emailSent,
    },
    emailSent
      ? `Invitation email sent to ${email}`
      : "Invitation link created (copy link to share)",
    201
  );
});
