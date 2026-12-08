import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import Organization from "@/models/Organization";
import OrganizationInvite from "@/models/OrganizationInvite";
import { BadRequestError, NotFoundError } from "@/lib/api/response-handler";

export function normalizeOrgRole(role) {
  const s = String(role || "").toLowerCase();
  if (s === "org:admin" || s === "admin" || s === "super_admin" || s === "hr_admin" || s.includes("admin")) {
    return "org:admin";
  }
  return "org:member";
}

export async function syncUserMemberships(user) {
  if (!user) return null;
  await dbConnect();

  if (user.role === "thunder-admin") {
    let thunderDirty = false;
    if (!user.organizationId) {
      const firstOrg = await Organization.findOne({ isActive: { $ne: false } })
        .sort({ createdAt: 1 })
        .select("orgId")
        .lean();
      if (firstOrg?.orgId) {
        user.organizationId = firstOrg.orgId;
        thunderDirty = true;
      }
    }
    if (!user.isOnboarded) {
      user.isOnboarded = true;
      thunderDirty = true;
    }
    if (thunderDirty && typeof user.save === "function") {
      await user.save();
    }
    return user;
  }

  let dirty = false;
  const memberships = Array.isArray(user.memberships)
    ? user.memberships.map((m) => ({
        organizationId: m.organizationId,
        role: normalizeOrgRole(m.role),
        employeeProfile: m.employeeProfile || null,
        joinedAt: m.joinedAt || new Date(),
      }))
    : [];

  const upsertMembership = (orgId, role, employeeProfile = null) => {
    if (!orgId) return;
    const idx = memberships.findIndex((m) => m.organizationId === orgId);
    const normalizedRole = normalizeOrgRole(role);
    if (idx === -1) {
      memberships.push({
        organizationId: orgId,
        role: normalizedRole,
        employeeProfile: employeeProfile || null,
        joinedAt: new Date(),
      });
      dirty = true;
    } else {
      if (normalizedRole === "org:admin" && memberships[idx].role !== "org:admin") {
        memberships[idx].role = "org:admin";
        dirty = true;
      }
      if (employeeProfile && !memberships[idx].employeeProfile) {
        memberships[idx].employeeProfile = employeeProfile;
        dirty = true;
      }
    }
  };

  if (user.organizationId) {
    upsertMembership(user.organizationId, user.role, user.employeeProfile);
  }

  const email = String(user.email || "").toLowerCase().trim();
  const empQuery = [
    ...(email ? [{ email }] : []),
    ...(user.clerkId ? [{ clerkId: user.clerkId }] : []),
  ];

  if (empQuery.length > 0) {
    const employees = await Employee.find({ $or: empQuery })
      .select("_id organizationId role")
      .lean();

    for (const emp of employees) {
      if (emp?.organizationId) {
        upsertMembership(emp.organizationId, emp.role || "org:member", emp._id);
      }
    }
  }

  if (dirty) {
    user.memberships = memberships;
  }

  if (memberships.length > 0) {
    const active =
      memberships.find((m) => m.organizationId === user.organizationId) || memberships[0];

    if (user.organizationId !== active.organizationId) {
      user.organizationId = active.organizationId;
      dirty = true;
    }
    if (normalizeOrgRole(user.role) !== active.role) {
      user.role = active.role;
      dirty = true;
    }
    if (active.employeeProfile && String(user.employeeProfile || "") !== String(active.employeeProfile)) {
      user.employeeProfile = active.employeeProfile;
      dirty = true;
    }
    if (active.role === "org:admin" && !user.isOnboarded) {
      user.isOnboarded = true;
      dirty = true;
    } else if (active.employeeProfile && !user.isOnboarded) {
      user.isOnboarded = true;
      dirty = true;
    }
  }

  if (dirty && typeof user.save === "function") {
    await user.save();
  }

  return user;
}

export async function acceptOrganizationInvite(user, token) {
  if (!user || !token) return null;
  await dbConnect();

  const invite = await OrganizationInvite.findOne({ token: String(token).trim() });
  if (!invite) {
    throw new NotFoundError("Invitation link not found or invalid.");
  }
  if (invite.status === "REVOKED") {
    throw new BadRequestError("This invitation has been revoked.");
  }
  if (invite.status === "ACCEPTED") {
    throw new BadRequestError("This invitation has already been accepted.");
  }
  if (invite.expiresAt < new Date()) {
    invite.status = "EXPIRED";
    await invite.save();
    throw new BadRequestError("This invitation link has expired. Please ask your admin for a new one.");
  }

  const userEmail = String(user.email || "").toLowerCase().trim();
  if (invite.email && userEmail && invite.email !== userEmail) {
    throw new BadRequestError(
      `This invitation was sent to ${invite.email}. Please sign in or register with that email address.`
    );
  }

  const emp = await Employee.findOne({
    organizationId: invite.organizationId,
    email: userEmail,
  })
    .select("_id")
    .lean();

  const memberships = Array.isArray(user.memberships) ? [...user.memberships] : [];
  const existingIdx = memberships.findIndex((m) => m.organizationId === invite.organizationId);
  const invitedRole = normalizeOrgRole(invite.role);

  if (existingIdx === -1) {
    memberships.push({
      organizationId: invite.organizationId,
      role: invitedRole,
      employeeProfile: emp?._id || null,
      joinedAt: new Date(),
    });
  } else {
    memberships[existingIdx].role = invitedRole;
    if (emp?._id && !memberships[existingIdx].employeeProfile) {
      memberships[existingIdx].employeeProfile = emp._id;
    }
  }

  user.memberships = memberships;
  user.organizationId = invite.organizationId;
  user.role = invitedRole;
  user.employeeProfile = emp?._id || null;
  user.isOnboarded = invitedRole === "org:admin" ? true : Boolean(emp?._id);

  await user.save();

  invite.status = "ACCEPTED";
  invite.acceptedAt = new Date();
  await invite.save();

  return { user, invite };
}
