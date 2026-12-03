import mongoose from "mongoose";
import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import User from "@/models/User";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import {
  withErrorHandler,
  successResponse,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "@/lib/api/response-handler";

/**
 * PATCH /api/employees/[id]/team-lead
 * Admin-only endpoint to designate/revoke an employee as Team Lead (TL)
 * and bulk-assign/unassign team members to that TL.
 */
export const PATCH = withErrorHandler(async (req, { params }) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext?.isAdmin) {
    throw new ForbiddenError("Admin access required to manage Team Leads.");
  }

  const { id } = await params;
  if (!id || !mongoose.isValidObjectId(id)) {
    throw new BadRequestError("Valid employee ID is required");
  }

  const body = await req.json();
  const isTeamLead = Boolean(body?.isTeamLead);
  const rawMemberIds = Array.isArray(body?.assignedMemberIds) ? body.assignedMemberIds : [];

  await dbConnect();

  const tlEmployee = await Employee.findById(id);
  if (!tlEmployee) {
    throw new NotFoundError("Employee not found");
  }

  const tlObjId = tlEmployee._id;
  const effectiveOrgId = tlEmployee.organizationId || orgId;

  // Update TL status & role on Employee
  tlEmployee.isTeamLead = isTeamLead;
  if (isTeamLead && tlEmployee.role !== "org:admin") {
    tlEmployee.role = "TEAM_LEAD";
  } else if (!isTeamLead && tlEmployee.role === "TEAM_LEAD") {
    tlEmployee.role = "org:member";
  }
  await tlEmployee.save();

  // Sync User role if linked (preserve admin roles)
  const adminRoles = new Set(["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "ADMIN", "org:admin"]);
  const userQuery = {
    $or: [
      { employeeProfile: tlObjId },
      ...(tlEmployee.clerkId ? [{ clerkId: tlEmployee.clerkId }] : []),
      ...(tlEmployee.email ? [{ email: tlEmployee.email.toLowerCase().trim() }] : []),
    ],
  };
  const linkedUser = await User.findOne(userQuery);
  if (linkedUser && !adminRoles.has(linkedUser.role)) {
    linkedUser.role = isTeamLead ? "TEAM_LEAD" : "EMPLOYEE";
    await linkedUser.save();
  }

  const orgScope = effectiveOrgId
    ? {
        $or: [
          { organizationId: effectiveOrgId },
          { organizationId: "default_org" },
          { organizationId: { $exists: false } },
          { organizationId: null },
        ],
      }
    : {};

  // Update assigned members' teamLeads arrays
  if (isTeamLead) {
    const validMemberIds = rawMemberIds
      .filter((mId) => mongoose.isValidObjectId(mId) && String(mId) !== String(tlObjId))
      .map((mId) => new mongoose.Types.ObjectId(mId));

    await Promise.all([
      validMemberIds.length > 0
        ? Employee.updateMany(
            { _id: { $in: validMemberIds }, ...orgScope },
            { $addToSet: { teamLeads: tlObjId } }
          )
        : Promise.resolve(),
      Employee.updateMany(
        { _id: { $nin: [...validMemberIds, tlObjId] }, ...orgScope },
        { $pull: { teamLeads: tlObjId } }
      ),
    ]);
  } else {
    // If TL role was revoked, remove this employee from all members' teamLeads
    await Employee.updateMany(orgScope, { $pull: { teamLeads: tlObjId } });
  }

  return successResponse(
    {
      employeeId: String(tlObjId),
      isTeamLead,
      assignedCount: isTeamLead ? rawMemberIds.length : 0,
    },
    isTeamLead
      ? "Team Lead & team assignments updated successfully"
      : "Team Lead role removed and team unassigned"
  );
});
