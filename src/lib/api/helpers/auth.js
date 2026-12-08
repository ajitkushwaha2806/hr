import { UnauthorizedError } from "@/lib/api/response-handler";
import { getCurrentDbUser } from "@/lib/auth/session";
import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import Organization from "@/models/Organization";
import User from "@/models/User";

export async function getAuthContext() {
  const dbUser = await getCurrentDbUser();

  if (!dbUser) {
    throw new UnauthorizedError("Authentication required. Please sign in.");
  }

  await dbConnect();
  const isThunderAdmin = dbUser.role === "thunder-admin";
  let orgId = dbUser.organizationId || null;
  let orgRole = dbUser.role || "org:member";

  if (!isThunderAdmin && orgId && Array.isArray(dbUser.memberships) && dbUser.memberships.length > 0) {
    const activeMembership = dbUser.memberships.find((m) => m.organizationId === orgId);
    if (activeMembership?.role) {
      orgRole = activeMembership.role;
    }
  }

  if (!orgId && isThunderAdmin) {
    const firstOrg = await Organization.findOne({ isActive: { $ne: false } })
      .sort({ createdAt: 1 })
      .select("orgId")
      .lean();
    if (firstOrg?.orgId) {
      orgId = firstOrg.orgId;
    }
  }

  if (!orgId && !isThunderAdmin) {
    const emp = await Employee.findOne({
      $or: [
        ...(dbUser.employeeProfile ? [{ _id: dbUser.employeeProfile }] : []),
        { clerkId: dbUser.id },
        ...(dbUser.email ? [{ email: dbUser.email.toLowerCase() }] : []),
      ],
    })
      .select("organizationId role")
      .lean();

    if (emp?.organizationId) {
      orgId = emp.organizationId;
      orgRole = emp.role || orgRole;
    }
  }

  return {
    userId: dbUser.id,
    dbUserId: dbUser.dbUserId,
    orgId,
    orgRole,
    user: dbUser,
  };
}

export async function getAuthUser() {
  const dbUser = await getCurrentDbUser().catch(() => null);
  if (!dbUser) return null;

  const nameParts = String(dbUser.name || "").trim().split(/\s+/).filter(Boolean);
  return {
    id: dbUser.id,
    dbUserId: dbUser.dbUserId,
    primaryEmailAddress: dbUser.email ? { emailAddress: dbUser.email } : null,
    emailAddresses: dbUser.email ? [{ emailAddress: dbUser.email }] : [],
    phoneNumbers: dbUser.phone ? [{ phoneNumber: dbUser.phone }] : [],
    firstName: dbUser.firstName || nameParts[0] || "",
    lastName: dbUser.lastName || nameParts.slice(1).join(" ") || "",
    name: dbUser.name || "",
    fullName: dbUser.name || "",
    username: dbUser.name || "",
    imageUrl: dbUser.avatar || "",
    publicMetadata: { role: dbUser.role },
  };
}

export async function getUserRoleContext(authUser = null, orgId = null, orgRole = "org:member") {
  let userId = authUser?.id;
  let userEmail = (
    authUser?.primaryEmailAddress?.emailAddress ||
    authUser?.emailAddresses?.[0]?.emailAddress ||
    ""
  )
    .toLowerCase()
    .trim();
  let effectiveOrgRole = orgRole;
  let publicRole = String(authUser?.publicMetadata?.role || "").toUpperCase();

  await dbConnect();

  if (!userId) {
    const current = await getCurrentDbUser().catch(() => null);
    if (current) {
      userId = current.id;
      userEmail = current.email || userEmail;
      const activeMem =
        Array.isArray(current.memberships) && orgId
          ? current.memberships.find((m) => m.organizationId === orgId)
          : null;
      effectiveOrgRole =
        activeMem?.role ||
        (orgRole && orgRole !== "org:member" ? orgRole : current.role) ||
        effectiveOrgRole;
      publicRole = String(activeMem?.role || current.role || "").toUpperCase();
    }
  }

  let dbUser = null;
  if (userId || userEmail) {
    dbUser = await User.findOne({
      $or: [
        ...(userId ? [{ clerkId: userId }] : []),
        ...(userEmail ? [{ email: userEmail }] : []),
      ],
    })
      .select("role organizationId")
      .lean();
  }

  const effectiveRoleStr = String(effectiveOrgRole || "").toUpperCase();
  const dbUserRole = String(dbUser?.role || "").toUpperCase();

  let employee = null;
  if (userId || userEmail) {
    const query = {
      $or: [
        ...(userId ? [{ clerkId: userId }] : []),
        ...(userEmail ? [{ email: { $regex: new RegExp(`^${userEmail}$`, "i") } }] : []),
      ],
    };
    if (orgId) {
      employee = await Employee.findOne({ organizationId: orgId, ...query }).lean();
    }
    if (!employee) {
      employee = await Employee.findOne(query).lean();
    }
  }

  const empRole = String(employee?.role || "").toUpperCase();

  const isAdmin =
    effectiveRoleStr === "ORG:ADMIN" ||
    effectiveRoleStr.includes("ADMIN") ||
    publicRole.includes("ADMIN") ||
    dbUserRole === "ORG:ADMIN" ||
    dbUserRole.includes("ADMIN") ||
    empRole === "ORG:ADMIN" ||
    empRole.includes("ADMIN");

  const isTeamLead = Boolean(!isAdmin && (employee?.isTeamLead || empRole === "TEAM_LEAD"));

  let managedEmployeeIds = [];
  if (isTeamLead && employee?._id) {
    const managedDocs = await Employee.find({
      ...(orgId ? { organizationId: orgId } : {}),
      $or: [{ teamLead: employee._id }, { teamLeads: employee._id }],
    })
      .select("_id")
      .lean();
    managedEmployeeIds = managedDocs.map((m) => String(m._id));
  }

  return {
    isAdmin,
    isTeamLead,
    managedEmployeeIds,
    employee,
    employeeId: employee?._id ? String(employee._id) : null,
    userId,
    userEmail,
  };
}
