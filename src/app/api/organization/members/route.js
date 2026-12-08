import dbConnect from "@/lib/db";
import User from "@/models/User";
import { normalizeOrgRole } from "@/lib/auth/membership";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import {
  withErrorHandler,
  successResponse,
  ForbiddenError,
  BadRequestError,
  NotFoundError,
} from "@/lib/api/response-handler";

export const GET = withErrorHandler(async () => {
  await dbConnect();
  const { orgId, orgRole, dbUserId } = await getAuthContext();
  const authUser = await getAuthUser();
  const roleContext = await getUserRoleContext(authUser, orgId, orgRole);

  if (!roleContext.isAdmin || !orgId) {
    throw new ForbiddenError("Only Administrators can view organization members");
  }

  const users = await User.find({
    $or: [{ organizationId: orgId }, { "memberships.organizationId": orgId }],
    role: { $nin: ["thunder-admin", "SUPER_ADMIN"] },
  })
    .select("name email phone avatar role organizationId memberships status isOnboarded createdAt")
    .sort({ createdAt: -1 })
    .lean();

  const members = users.map((u) => {
    const membership = Array.isArray(u.memberships)
      ? u.memberships.find((m) => m.organizationId === orgId)
      : null;
    const effectiveRole = membership?.role || normalizeOrgRole(u.role);

    return {
      _id: String(u._id),
      name: u.name || u.email?.split("@")[0] || "User",
      email: u.email,
      phone: u.phone || "",
      avatar: u.avatar || "",
      role: effectiveRole,
      status: u.status || "ACTIVE",
      isOnboarded: Boolean(u.isOnboarded),
      joinedAt: membership?.joinedAt || u.createdAt,
      isCurrentUser: String(u._id) === String(dbUserId),
    };
  });

  return successResponse(members, "Organization members fetched successfully");
});

export const PATCH = withErrorHandler(async (req) => {
  await dbConnect();
  const { orgId, orgRole, dbUserId } = await getAuthContext();
  const authUser = await getAuthUser();
  const roleContext = await getUserRoleContext(authUser, orgId, orgRole);

  if (!roleContext.isAdmin || !orgId) {
    throw new ForbiddenError("Only Administrators can update member roles");
  }

  const body = await req.json();
  const memberId = String(body?.memberId || "").trim();
  const nextRole = body?.role === "org:admin" ? "org:admin" : "org:member";

  if (!memberId) {
    throw new BadRequestError("Member ID is required");
  }
  if (memberId === String(dbUserId) && nextRole !== "org:admin") {
    throw new BadRequestError("You cannot remove your own Administrator access");
  }

  const targetUser = await User.findById(memberId);
  if (!targetUser) {
    throw new NotFoundError("Member not found");
  }
  if (targetUser.role === "thunder-admin" || targetUser.role === "SUPER_ADMIN") {
    throw new ForbiddenError("Cannot modify platform administrator");
  }

  const memberships = Array.isArray(targetUser.memberships) ? targetUser.memberships : [];
  const idx = memberships.findIndex((m) => m.organizationId === orgId);

  if (idx !== -1) {
    memberships[idx].role = nextRole;
  } else if (targetUser.organizationId === orgId) {
    memberships.push({
      organizationId: orgId,
      role: nextRole,
      employeeProfile: targetUser.employeeProfile || null,
      joinedAt: targetUser.createdAt || new Date(),
    });
  } else {
    throw new NotFoundError("User is not a member of this organization");
  }

  targetUser.memberships = memberships;
  if (targetUser.organizationId === orgId) {
    targetUser.role = nextRole;
    if (nextRole === "org:admin") {
      targetUser.isOnboarded = true;
    }
  }

  await targetUser.save();

  return successResponse(
    { _id: String(targetUser._id), role: nextRole },
    `Updated role to ${nextRole === "org:admin" ? "Admin" : "Member"}`
  );
});
