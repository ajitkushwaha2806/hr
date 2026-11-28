import { AdvanceService } from "@/services/backend/advance";
import { getAuthContext, getAuthUser } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse } from "@/lib/api/response-handler";

export const GET = withErrorHandler(async () => {
  const { orgId } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const organizationId = orgId || "default_org";

  const data = await AdvanceService.getMyAdvances(clerkUser, organizationId);
  return successResponse(data, "Salary advance requests fetched successfully");
});

export const POST = withErrorHandler(async (req) => {
  const { orgId } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const organizationId = orgId || "default_org";

  const body = await req.json();
  const record = await AdvanceService.requestAdvance(clerkUser, organizationId, body);
  return successResponse(record, "Salary advance request submitted for approval", 201);
});

