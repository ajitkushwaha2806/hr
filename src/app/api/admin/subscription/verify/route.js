import crypto from "crypto";
import { SeverityNumber } from "@opentelemetry/api-logs";
import { after } from "next/server";
import dbConnect from "@/lib/db";
import Organization from "@/models/Organization";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import {
  withErrorHandler,
  successResponse,
  BadRequestError,
  ForbiddenError,
} from "@/lib/api/response-handler";
import { getPlanById, computePlanAmountInr, TRIAL_PLAN } from "@/constants/subscription";
import { flushPostHogLogs, posthogLogger } from "@/lib/posthog-logs";

/**
 * POST /api/admin/subscription/verify
 * Verifies Razorpay HMAC-SHA256 signature and activates/upgrades the organization's plan.
 */
export const POST = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext?.isAdmin) {
    throw new ForbiddenError("Admin access required to verify subscription payment.");
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new BadRequestError("Razorpay secret is not configured.");
  }

  const body = await req.json();
  const {
    razorpay_payment_id,
    razorpay_subscription_id,
    razorpay_order_id,
    razorpay_signature,
    planId = "starter",
    billingCycle = "monthly",
    razorpayPlanId = "",
  } = body || {};

  if (!razorpay_payment_id || !razorpay_signature) {
    throw new BadRequestError("Missing Razorpay payment verification parameters.");
  }

  const payload = razorpay_subscription_id
    ? `${razorpay_payment_id}|${razorpay_subscription_id}`
    : `${razorpay_order_id}|${razorpay_payment_id}`;

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    throw new BadRequestError("Invalid payment signature. Verification failed.");
  }

  const targetOrgId = orgId || "default_org";
  await dbConnect();

  const plan = getPlanById(planId);
  const cleanBilling = billingCycle === "annual" ? "annual" : "monthly";
  const now = new Date();

  let periodDays = 30;
  let nextStatus = "ACTIVE";
  if (planId === "trial") {
    periodDays = TRIAL_PLAN.trialDays;
    nextStatus = "TRIALING";
  } else if (cleanBilling === "annual") {
    periodDays = 365;
  }

  const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
  const amountInr = computePlanAmountInr(plan, cleanBilling);

  const paymentEntry = {
    paymentId: razorpay_payment_id,
    orderId: razorpay_order_id || "",
    subscriptionId: razorpay_subscription_id || "",
    planId: plan.id,
    planName: plan.title,
    billingCycle: planId === "trial" ? "monthly" : cleanBilling,
    amount: amountInr,
    currency: "INR",
    status: "CAPTURED",
    paidAt: now,
  };

  const updatedOrg = await Organization.findOneAndUpdate(
    { orgId: targetOrgId },
    {
      $set: {
        "subscription.planId": plan.id,
        "subscription.planName": plan.title,
        "subscription.status": nextStatus,
        "subscription.billingCycle": planId === "trial" ? "monthly" : cleanBilling,
        "subscription.maxEmployees": plan.maxEmployees || 10,
        "subscription.trialUsed": true,
        "subscription.razorpaySubscriptionId": razorpay_subscription_id || "",
        "subscription.razorpayPlanId": razorpayPlanId || "",
        "subscription.razorpayOrderId": razorpay_order_id || "",
        "subscription.razorpayPaymentId": razorpay_payment_id,
        "subscription.currentPeriodStart": now,
        "subscription.currentPeriodEnd": periodEnd,
        ...(planId === "trial" ? { "subscription.trialEndsAt": periodEnd } : {}),
      },
      $push: {
        "subscription.paymentHistory": {
          $each: [paymentEntry],
          $position: 0,
        },
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();

  posthogLogger?.emit({
    body: "Subscription payment verified",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      subscription_plan: plan.id,
      billing_cycle: planId === "trial" ? "monthly" : cleanBilling,
      subscription_status: nextStatus.toLowerCase(),
    },
  });
  after(() => flushPostHogLogs());

  return successResponse(
    {
      verified: true,
      subscription: updatedOrg.subscription,
    },
    `${plan.title} plan activated successfully!`
  );
});
