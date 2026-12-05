import { EmployeeService } from "@/services/backend/employee";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import { validateRequiredFields } from "@/lib/api/helpers/validator";
import { withErrorHandler, successResponse, BadRequestError } from "@/lib/api/response-handler";

const EMPLOYEE_REQUIRED_FIELDS = ["firstName", "lastName", "email", "phone"];

export const GET = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const { searchParams } = new URL(req.url);

  // If requesting list of designated team leads for dropdown assignment
  if (searchParams.get("teamLeads") === "true") {
    const leads = await EmployeeService.getTeamLeads(orgId);
    return successResponse(leads, "Team leads fetched successfully");
  }

  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  const search = searchParams.get("search") || "";
  const department = searchParams.get("department") || "";
  const status = searchParams.get("status") || "";
  const employmentType = searchParams.get("employmentType") || "";
  const page = searchParams.get("page") || 1;
  const limit = searchParams.get("limit") || 50;

  const result = await EmployeeService.getEmployees({
    organizationId: orgId,
    search,
    department,
    status,
    employmentType,
    page,
    limit,
    callerContext,
  });

  if (!callerContext?.isAdmin && Array.isArray(result?.employees)) {
    result.employees = result.employees.map((emp) => {
      if (!emp || typeof emp !== "object") return emp;
      const safeEmp = { ...emp };
      delete safeEmp.salary;
      delete safeEmp.bankDetails;
      return safeEmp;
    });
  }

  return successResponse(result, "Employees fetched successfully");
});

export const POST = withErrorHandler(async (req) => {
  const { orgId } = await getAuthContext();
  const data = await req.json();

  const { isValid, message } = validateRequiredFields(data, EMPLOYEE_REQUIRED_FIELDS);
  if (!isValid) {
    throw new BadRequestError(message);
  }

  const effectiveOrgId = data.organizationId || orgId || "default_org";

  // Enforce organization subscription employee limit
  const { default: Organization } = await import("@/models/Organization");
  const { default: Employee } = await import("@/models/Employee");
  const orgDoc = await Organization.findOne({ orgId: effectiveOrgId }).select("subscription").lean();
  if (orgDoc?.subscription) {
    const sub = orgDoc.subscription;
    if (sub.status === "EXPIRED" || sub.status === "CANCELLED") {
      throw new BadRequestError(
        "Your subscription has expired. Please renew your plan in Subscription to add employees."
      );
    }
    const maxEmployees = Number(sub.maxEmployees) || 0;
    if (maxEmployees > 0) {
      const currentCount = await Employee.countDocuments({
        $or: [
          { organizationId: effectiveOrgId },
          { organizationId: "default_org" },
          { organizationId: { $exists: false } },
          { organizationId: null },
        ],
      });
      if (currentCount >= maxEmployees) {
        throw new BadRequestError(
          `Employee limit reached (${currentCount}/${maxEmployees}) on your ${sub.planName || "current"} plan. Please upgrade in Subscription.`
        );
      }
    }
  }

  const newEmployee = await EmployeeService.createEmployee({
    ...data,
    organizationId: effectiveOrgId,
  });

  if (data.sendOnboardingInvite && newEmployee?.email && effectiveOrgId) {
    try {
      const crypto = await import("crypto");
      const { default: Organization } = await import("@/models/Organization");
      const { default: OrganizationInvite } = await import("@/models/OrganizationInvite");
      const { sendOrganizationInviteEmail } = await import("@/lib/auth/otp");

      const org = await Organization.findOne({ orgId: effectiveOrgId, isActive: true }).lean();
      await OrganizationInvite.updateMany(
        { organizationId: effectiveOrgId, email: newEmployee.email, status: "PENDING" },
        { $set: { status: "REVOKED" } }
      );
      const token = crypto.randomBytes(24).toString("hex");
      const reqUrl = new URL(req.url);
      const baseUrl = (
        process.env.NEXT_PUBLIC_BASE_APP ||
        reqUrl.origin ||
        "http://localhost:3000"
      ).replace(/\/$/, "");
      const inviteUrl = `${baseUrl}/invite/${token}`;

      await OrganizationInvite.create({
        token,
        organizationId: effectiveOrgId,
        organizationName: org?.name || "HrBook.in",
        email: newEmployee.email,
        role: "org:member",
        invitedByName: "Admin",
        status: "PENDING",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      await sendOrganizationInviteEmail({
        to: newEmployee.email,
        organizationName: org?.name || "HrBook.in",
        role: "org:member",
        invitedByName: "Admin",
        inviteUrl,
      });
    } catch (err) {
      console.warn("Onboarding invite email skipped/failed:", err?.message);
    }
  }

  return successResponse(newEmployee, "Employee created successfully", 201);
});
