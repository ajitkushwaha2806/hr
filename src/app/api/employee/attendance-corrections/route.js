import { getAuthContext, getAuthUser } from "@/lib/api/helpers/auth";
import { AttendanceCorrectionService } from "@/services/backend/attendance-correction";
import {
  withErrorHandler,
  successResponse,
  UnauthorizedError,
} from "@/lib/api/response-handler";

export const GET = withErrorHandler(async () => {
  const { orgId } = await getAuthContext();
  const authUser = await getAuthUser();
  if (!authUser) {
    throw new UnauthorizedError("Please sign in to view attendance corrections");
  }

  const result = await AttendanceCorrectionService.getEmployeeCorrections(
    authUser,
    orgId
  );
  return successResponse(result, "Attendance corrections fetched successfully");
});

export const POST = withErrorHandler(async (req) => {
  const { orgId } = await getAuthContext();
  const authUser = await getAuthUser();
  if (!authUser) {
    throw new UnauthorizedError("Please sign in to submit a correction request");
  }

  const body = await req.json();
  const correction = await AttendanceCorrectionService.requestCorrection(
    authUser,
    orgId,
    body
  );
  return successResponse(
    correction,
    "Attendance correction request submitted successfully",
    201
  );
});
