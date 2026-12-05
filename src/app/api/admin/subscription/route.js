import dbConnect from "@/lib/db";
import Organization from "@/models/Organization";
import Employee from "@/models/Employee";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse, ForbiddenError } from "@/lib/api/response-handler";

/**
 * GET /api/admin/subscription
 * Returns the organization's current subscription status, employee usage, and payment history.
 */
export const GET = withErrorHandler(async () => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext?.isAdmin) {
    throw new ForbiddenError("Admin access required to manage subscription.");
  }

  const targetOrgId = orgId || "default_org";
  await dbConnect();

  let org = await Organization.findOne({ orgId: targetOrgId });
  if (!org) {
    org = await Organization.create({
      orgId: targetOrgId,
      name: "HrBook.in Organization",
    });
  }

  // Initialize default 14-day free trial if subscription object is missing on legacy docs
  if (!org.subscription || !org.subscription.planId) {
    const now = new Date();
    const trialEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    org.subscription = {
      planId: "free_trial",
      planName: "14-Day Free Trial",
      status: "TRIALING",
      billingCycle: "monthly",
      maxEmployees: 10,
      currentPeriodStart: now,
      currentPeriodEnd: trialEnd,
      trialEndsAt: trialEnd,
      paymentHistory: [],
    };
    await org.save();
  } else if (
    (org.subscription.status === "TRIALING" || org.subscription.status === "ACTIVE") &&
    org.subscription.currentPeriodEnd &&
    new Date(org.subscription.currentPeriodEnd) < new Date()
  ) {
    org.subscription.status = "EXPIRED";
    await org.save();
  }

  const empFilter = orgId
    ? {
        $or: [
          { organizationId: orgId },
          { organizationId: "default_org" },
          { organizationId: { $exists: false } },
          { organizationId: null },
        ],
      }
    : {};

  const employeeCount = await Employee.countDocuments(empFilter);

  return successResponse(
    {
      subscription: org.subscription,
      employeeCount,
      organization: {
        orgId: org.orgId,
        name: org.name,
        email: org.email || clerkUser?.email || "",
        phone: org.phone || "",
      },
    },
    "Subscription fetched successfully"
  );
});
