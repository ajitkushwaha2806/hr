import {
  getAuthContext,
  getAuthUser,
  getUserRoleContext,
} from "@/lib/api/helpers/auth";
import { AttendanceCorrectionService } from "@/services/backend/attendance-correction";
import {
  withErrorHandler,
  successResponse,
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from "@/lib/api/response-handler";

export const GET = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const authUser = await getAuthUser();
  if (!authUser) throw new UnauthorizedError("Please sign in");

  const callerContext = await getUserRoleContext(authUser, orgId, orgRole);
  if (!callerContext.isAdmin) {
    throw new ForbiddenError("Admin access required to manage attendance corrections");
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "all";
  const result = await AttendanceCorrectionService.getAdminCorrections(orgId, {
    status,
  });

  return successResponse(result, "Attendance corrections retrieved successfully");
});

export const PATCH = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const authUser = await getAuthUser();
  if (!authUser) throw new UnauthorizedError("Please sign in");

  const callerContext = await getUserRoleContext(authUser, orgId, orgRole);
  if (!callerContext.isAdmin) {
    throw new ForbiddenError("Admin access required to review attendance corrections");
  }

  const body = await req.json();
  const id = body?.id;
  if (!id) throw new BadRequestError("Correction request ID is required");

  const reviewedBy =
    authUser?.name ||
    authUser?.fullName ||
    `${authUser?.firstName || ""} ${authUser?.lastName || ""}`.trim() ||
    authUser?.username ||
    authUser?.emailAddresses?.[0]?.emailAddress ||
    "Admin";

  const updated = await AttendanceCorrectionService.reviewCorrection(id, orgId, {
    action: body?.action,
    adminRemarks: body?.adminRemarks,
    reviewedBy,
  });

  return successResponse(
    updated,
    `Attendance correction ${String(body?.action || "").toLowerCase() === "approve" ? "approved" : "rejected"}`
  );
});
