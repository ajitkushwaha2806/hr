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

const RAZORPAY_API = "https://api.razorpay.com/v1";

function getRazorpayAuthHeader() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new BadRequestError(
      "Razorpay credentials are not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env."
    );
  }
  const token = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  return { auth: `Basic ${token}`, keyId };
}

/**
 * POST /api/admin/subscription/create
 * Creates a Razorpay Order for either the ₹9 3-day trial
 * or a full Monthly / Annual plan (Starter ₹499, Growth ₹999, Enterprise ₹2,499).
 */
export const POST = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext?.isAdmin) {
    throw new ForbiddenError("Admin access required to initiate subscription payment.");
  }

  const body = await req.json();
  const planId = String(body?.planId || "starter").trim();
  const billingCycle = body?.billingCycle === "annual" ? "annual" : "monthly";
  const orgName = String(body?.organizationName || "").trim();
  const userName =
    `${clerkUser?.firstName || ""} ${clerkUser?.lastName || ""}`.trim() ||
    clerkUser?.username ||
    "Admin";
  const userEmail = clerkUser?.email || "";

  if (planId === "trial") {
    await dbConnect();
    const org = await Organization.findOne({ orgId: orgId || "default_org" })
      .select("subscription.trialUsed")
      .lean();
    if (org?.subscription?.trialUsed) {
      throw new BadRequestError(
        "You have already used the 3-day ₹9 trial. Please choose Starter (₹499/mo) or another plan."
      );
    }
  }

  const { auth, keyId } = getRazorpayAuthHeader();
  const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || keyId;

  const isTrial = planId === "trial";
  const plan = getPlanById(planId);
  const totalAmountInr = isTrial ? TRIAL_PLAN.trialPrice : computePlanAmountInr(plan, billingCycle);

  const orderRes = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: {
      Authorization: auth,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: totalAmountInr * 100,
      currency: "INR",
      receipt: `hrbook_${plan.id}_${Date.now()}`,
      notes: {
        orgId: orgId || "default_org",
        planId: plan.id,
        planTitle: plan.title,
        billingCycle: isTrial ? "trial_3_days" : billingCycle,
        company: orgName,
        name: userName,
        email: userEmail,
      },
    }),
  });

  const orderData = await orderRes.json();
  if (!orderRes.ok) {
    throw new BadRequestError(
      orderData?.error?.description || "Failed to create Razorpay order."
    );
  }

  return successResponse(
    {
      mode: "order",
      orderId: orderData.id,
      amount: orderData.amount,
      keyId: publicKeyId,
      planId: plan.id,
      planName: plan.title,
      billingCycle: isTrial ? "monthly" : billingCycle,
    },
    "Razorpay order initialized"
  );
});
