import { getAuthContext, getAuthUser } from "@/lib/api/helpers/auth";
import { OnboardingService } from "@/services/backend/onboarding";
import { withErrorHandler, successResponse, UnauthorizedError } from "@/lib/api/response-handler";

export const GET = withErrorHandler(async () => {
  const { orgId, orgRole } = await getAuthContext();
  const authUser = await getAuthUser();
  if (!authUser) {
    throw new UnauthorizedError("Please sign in to access onboarding");
  }

  const result = await OnboardingService.getStatus(authUser, { orgId, orgRole });
  return successResponse(result, "Onboarding status retrieved successfully");
});

export const POST = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const authUser = await getAuthUser();
  if (!authUser) {
    throw new UnauthorizedError("Please sign in to complete onboarding");
  }

  const body = await req.json();
  const result = await OnboardingService.completeOnboarding(authUser, body, { orgId, orgRole });
  return successResponse(result, "Employee onboarding completed successfully!");
});
