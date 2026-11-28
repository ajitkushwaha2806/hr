import { AdvanceService } from "@/services/backend/advance";
import { getAuthContext, getAuthUser } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse } from "@/lib/api/response-handler";

export const DELETE = withErrorHandler(async (_req, context) => {
  const { orgId } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const organizationId = orgId || "default_org";
  const { id } = await context.params;

  const data = await AdvanceService.cancelAdvance(clerkUser, organizationId, id);
  return successResponse(data, "Advance request cancelled successfully");
});

