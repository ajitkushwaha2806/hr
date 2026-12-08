import { SeverityNumber } from "@opentelemetry/api-logs";
import { after } from "next/server";
import { CheckInService } from "@/services/backend/checkin";
import { getAuthContext, getAuthUser } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse, BadRequestError } from "@/lib/api/response-handler";
import { flushPostHogLogs, posthogLogger } from "@/lib/posthog-logs";

export const POST = withErrorHandler(async (req) => {
  const { orgId } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const organizationId = orgId || "default_org";

  const body = await req.json();
  const { latitude, longitude, accuracyMeters, selfieUrl } = body;

  if (latitude === undefined || longitude === undefined) {
    throw new BadRequestError("Latitude and longitude are required for check-in verification");
  }

  if (!selfieUrl) {
    throw new BadRequestError("Live camera selfie is required for face match verification");
  }

  const result = await CheckInService.checkIn(clerkUser, organizationId, {
    latitude: Number(latitude),
    longitude: Number(longitude),
    accuracyMeters: Number(accuracyMeters) || 0,
    selfieUrl,
  });

  posthogLogger?.emit({
    body: "Attendance check-in verified",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      attendance_action: "check_in",
      verification: "biometric",
    },
  });
  after(() => flushPostHogLogs());

  return successResponse(result, "Check-in verified and marked successfully");
});
