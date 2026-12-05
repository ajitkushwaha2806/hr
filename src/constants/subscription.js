export const SUBSCRIPTION_PLANS = [
  {
    id: "starter",
    title: "Starter",
    description: "Ideal for small teams moving off manual registers.",
    price: 499,
    duration: "month",
    maxEmployees: 10,
    billingCycleLabel: "Up to 10 employees",
    isPopular: false,
    features: [
      "Geo-Fencing & Face Scan Attendance",
      "Leave & Salary Advance Management",
      "Automated Payroll & Payslips",
      "Employee Management & TL-Based Roles",
      "Attendance & Payroll Reports",
      "Employee App (Web & Android)",
    ],
  },
  {
    id: "growth",
    title: "Growth",
    description: "Complete attendance & automated payroll for growing companies.",
    price: 999,
    duration: "month",
    maxEmployees: 25,
    billingCycleLabel: "Up to 25 employees",
    isPopular: true,
    badge: "Most Popular",
    features: [
      "Everything in Starter",
      "1-Click Automated Payroll",
      "PF, ESI, PT & TDS Compliance",
      "Biometric Device Integration",
      "Multi-Branch Geo-Fencing",
    ],
  },
  {
    id: "enterprise",
    title: "Enterprise",
    description: "Tailored workflows & priority support for large workforces.",
    price: 2499,
    duration: "month",
    maxEmployees: 100,
    billingCycleLabel: "Up to 100 employees",
    isPopular: false,
    badge: "Best Value",
    features: [
      "Everything in Growth",
      "Custom Approval Workflows",
      "Dedicated Account Manager",
      "REST API & Tally / ERP Sync",
      "24/7 Priority Phone Support",
    ],
  },
];

export const TRIAL_PLAN = {
  id: "trial",
  title: "3-Day Trial",
  description: "Unlock full HRBook access for 3 days at ₹9, then ₹499/month.",
  trialPrice: 9,
  recurringPrice: 499,
  maxEmployees: 10,
  trialDays: 3,
};

export function getPlanById(planId) {
  if (planId === "trial") {
    return {
      ...TRIAL_PLAN,
      price: TRIAL_PLAN.trialPrice,
    };
  }
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[0];
}

export function computePlanAmountInr(plan, billingCycle = "monthly") {
  if (!plan || plan.id === "trial") return TRIAL_PLAN.trialPrice;
  const basePrice = Number(plan.price) || 499;
  if (billingCycle === "annual") {
    const discountedMonthly = Math.round(basePrice * 0.8);
    return discountedMonthly * 12;
  }
  return basePrice;
}
