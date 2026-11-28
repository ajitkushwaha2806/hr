import mongoose from "mongoose";
import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import {
  withErrorHandler,
  successResponse,
  BadRequestError,
  ForbiddenError,
} from "@/lib/api/response-handler";

/**
 * PATCH /api/admin/payroll/bulk-update
 * Bulk updates monthly salaries for multiple employees in a single atomic batch.
 * Payload: { updates: [{ id: string, salary: number }] }
 */
export const PATCH = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext?.isAdmin) {
    throw new ForbiddenError("Only administrators can bulk update payroll salaries.");
  }

  const body = await req.json();
  const updates = Array.isArray(body?.updates) ? body.updates : [];

  if (updates.length === 0) {
    throw new BadRequestError("No salary updates provided.");
  }

  const orgScope = orgId
    ? {
        $or: [
          { organizationId: orgId },
          { organizationId: "default_org" },
          { organizationId: { $exists: false } },
          { organizationId: null },
        ],
      }
    : {};

  const bulkOps = [];
  const updatedIds = [];

  for (const item of updates) {
    const id = item?.id;
    const salary = Number(item?.salary);

    if (!id || !mongoose.isValidObjectId(id)) {
      throw new BadRequestError(`Invalid employee identifier: ${id}`);
    }
    if (!Number.isFinite(salary) || salary < 0) {
      throw new BadRequestError(`Invalid salary amount for employee ${id}`);
    }

    const roundedSalary = Math.round(salary);
    updatedIds.push(id);
    bulkOps.push({
      updateOne: {
        filter: {
          _id: new mongoose.Types.ObjectId(id),
          ...orgScope,
        },
        update: {
          $set: { salary: roundedSalary },
        },
      },
    });
  }

  await dbConnect();
  const result = await Employee.bulkWrite(bulkOps, { ordered: false });

  return successResponse(
    {
      matchedCount: result.matchedCount || 0,
      modifiedCount: result.modifiedCount || 0,
      updatedIds,
    },
    `Updated payroll for ${updatedIds.length} employee${updatedIds.length === 1 ? "" : "s"} successfully.`
  );
});

