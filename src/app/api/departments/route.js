import dbConnect from "@/lib/db";
import { getAuthContext } from "@/lib/api/helpers/auth";
import Department from "@/models/Department";
import { DepartmentBackendService } from "@/services/backend/department";
import { withErrorHandler, successResponse } from "@/lib/api/response-handler";

export const GET = withErrorHandler(async (req) => {
  await dbConnect();

  const { searchParams } = new URL(req.url);
  let orgId = searchParams.get("orgId") || req.headers.get("x-organization-id");

  if (!orgId) {
    try {
      const ctx = await getAuthContext();
      if (ctx?.orgId) {
        orgId = ctx.orgId;
      }
    } catch {
      // Unauthenticated request falls back to default org
    }
  }

  if (!orgId) {
    const existing = await Department.findOne({}).lean();
    orgId = existing?.organizationId || "default_org";
  }

  const departments = await DepartmentBackendService.getDepartments(orgId, { autoSeed: true });
  return successResponse(departments, "Departments fetched successfully");
});
