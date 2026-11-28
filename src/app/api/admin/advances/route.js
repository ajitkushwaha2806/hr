import { AdvanceService } from "@/services/backend/advance";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse, ForbiddenError } from "@/lib/api/response-handler";

export const GET = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext.isAdmin) {
    throw new ForbiddenError("Admin access required");
  }

  const organizationId = orgId || "default_org";
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";

  const data = await AdvanceService.adminGetAdvances(organizationId, { status, search });
  return successResponse(data, "Admin salary advances fetched successfully");
});

export const PATCH = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext.isAdmin) {
    throw new ForbiddenError("Admin access required");
  }

  const organizationId = orgId || "default_org";
  const body = await req.json();
  const { advanceId, action, adminRemarks, disbursementRef } = body || {};

  const record = await AdvanceService.adminReviewAdvance(clerkUser, organizationId, advanceId, {
    action,
    adminRemarks,
    disbursementRef,
  });

  const actionLabel =
    action === "APPROVE"
      ? "approved"
      : action === "DISBURSE"
        ? "marked as disbursed"
        : "rejected";

  return successResponse(record, `Advance request ${actionLabel} successfully`);
});

export const POST = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext.isAdmin) {
    throw new ForbiddenError("Admin access required");
  }

  const organizationId = orgId || "default_org";
  const body = await req.json();

  const record = await AdvanceService.adminCreateAdvance(clerkUser, organizationId, body);
  return successResponse(record, "Salary advance recorded successfully", 201);
});

