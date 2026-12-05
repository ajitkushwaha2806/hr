import mongoose from "mongoose";

const OrganizationSchema = new mongoose.Schema(
  {
    orgId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: "default_org",
      index: true,
    },
    name: {
      type: String,
      required: [true, "Organization name is required"],
      trim: true,
      default: "HrBook.in Organization",
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      default: "default-org",
    },
    logo: {
      type: String,
      default: "/assets/icons/logo.png",
    },
    email: {
      type: String,
      default: "",
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    website: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      default: "",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    subscription: {
      planId: {
        type: String,
        enum: ["pending_trial", "free_trial", "trial", "starter", "growth", "enterprise"],
        default: "free_trial",
      },
      planName: {
        type: String,
        default: "14-Day Free Trial",
      },
      status: {
        type: String,
        enum: ["PENDING_TRIAL", "TRIALING", "ACTIVE", "PAST_DUE", "CANCELLED", "EXPIRED"],
        default: "TRIALING",
      },
      trialUsed: {
        type: Boolean,
        default: false,
      },
      billingCycle: {
        type: String,
        enum: ["monthly", "annual"],
        default: "monthly",
      },
      maxEmployees: {
        type: Number,
        default: 10,
      },
      razorpayCustomerId: { type: String, default: "" },
      razorpaySubscriptionId: { type: String, default: "" },
      razorpayPlanId: { type: String, default: "" },
      razorpayOrderId: { type: String, default: "" },
      razorpayPaymentId: { type: String, default: "" },
      currentPeriodStart: { type: Date, default: Date.now },
      currentPeriodEnd: {
        type: Date,
        default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
      trialEndsAt: {
        type: Date,
        default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
      paymentHistory: [
        {
          paymentId: String,
          orderId: String,
          subscriptionId: String,
          planId: String,
          planName: String,
          billingCycle: String,
          amount: Number,
          currency: { type: String, default: "INR" },
          status: { type: String, default: "CAPTURED" },
          paidAt: { type: Date, default: Date.now },
        },
      ],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Organization ||
  mongoose.model("Organization", OrganizationSchema);

