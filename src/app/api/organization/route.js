import dbConnect from "@/lib/db";
import Organization from "@/models/Organization";
import User from "@/models/User";
import { syncUserMemberships } from "@/lib/auth/membership";
import { getAuthContext, getUserRoleContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse, ForbiddenError } from "@/lib/api/response-handler";

export const GET = withErrorHandler(async () => {
  await dbConnect();
  const { userId, dbUserId } = await getAuthContext();

  const dbUser = await User.findOne({
    $or: [...(dbUserId ? [{ _id: dbUserId }] : []), { clerkId: userId }],
  });

  if (dbUser) {
    await syncUserMemberships(dbUser);
  }

  const isThunderAdmin = dbUser?.role === "thunder-admin";
  const memberships = Array.isArray(dbUser?.memberships) ? dbUser.memberships : [];
  const activeOrgId = dbUser?.organizationId || null;

  if (isThunderAdmin) {
    const allOrgs = await Organization.find({ isActive: { $ne: false } })
      .sort({ createdAt: 1 })
      .lean();

    const organizations = allOrgs.map((o) => ({
      ...o,
      role: "thunder-admin",
    }));

    const activeOrg =
      organizations.find((o) => o.orgId === activeOrgId) || organizations[0] || null;

    if (!activeOrg) {
      return successResponse(
        {
          orgId: null,
          name: null,
          organizations: [],
          membership: null,
        },
        "No organization found"
      );
    }

    return successResponse(
      {
        ...activeOrg,
        companyName: activeOrg.name,
        companyLogo: activeOrg.logo,
        membership: {
          organizationId: activeOrg.orgId,
          role: "thunder-admin",
        },
        organizations,
      },
      "Organization fetched successfully"
    );
  }

  if (!activeOrgId || memberships.length === 0) {
    return successResponse(
      {
        orgId: null,
        name: null,
        organizations: [],
        membership: null,
      },
      "No organization found"
    );
  }

  const orgIds = memberships.map((m) => m.organizationId);
  const orgDocs = await Organization.find({ orgId: { $in: orgIds }, isActive: { $ne: false } })
    .sort({ createdAt: 1 })
    .lean();

  const roleMap = new Map(memberships.map((m) => [m.organizationId, m.role]));
  const organizations = orgDocs.map((o) => ({
    ...o,
    role: roleMap.get(o.orgId) || "org:member",
  }));

  const activeOrg =
    organizations.find((o) => o.orgId === activeOrgId) || organizations[0] || null;

  if (!activeOrg) {
    return successResponse(
      {
        orgId: null,
        name: null,
        organizations: [],
        membership: null,
      },
      "No active organization found"
    );
  }

  return successResponse(
    {
      ...activeOrg,
      companyName: activeOrg.name,
      companyLogo: activeOrg.logo,
      membership: {
        organizationId: activeOrg.orgId,
        role: activeOrg.role || "org:member",
      },
      organizations,
    },
    "Organization fetched successfully"
  );
});

export const POST = withErrorHandler(async (req) => {
  await dbConnect();
  const { orgId, orgRole } = await getAuthContext();
  const roleContext = await getUserRoleContext(null, orgId, orgRole);

  if (!roleContext.isAdmin) {
    throw new ForbiddenError("Only Administrators can update organization settings");
  }

  const effectiveOrgId = orgId || "default_org";
  const body = await req.json();

  const updateData = {
    name: body.name?.trim() || body.companyName?.trim() || "HrBook.in Organization",
    logo: body.logo || body.companyLogo || "/assets/icons/logo.png",
    email: body.email?.trim() || body.companyEmail?.trim() || "",
    phone: body.phone?.trim() || body.companyPhone?.trim() || "",
    website: body.website?.trim() || body.companyWebsite?.trim() || "",
    address: body.address?.trim() || body.companyAddress?.trim() || "",
    isActive: true,
  };

  const updatedOrg = await Organization.findOneAndUpdate(
    { orgId: effectiveOrgId },
    { $set: updateData },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return successResponse(updatedOrg, "Organization updated successfully");
});
