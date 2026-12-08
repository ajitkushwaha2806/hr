"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import axios from "axios";
import posthog from "posthog-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  CheckCircle2,
  RefreshCw,
  Check,
  Loader2,
  Receipt,
  ShieldCheck,
  Zap,
  Crown,
  Building2,
  Users,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  Sparkles,
  AlertCircle,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import useNotification from "@/store/hooks/useNotification";
import { useAuthUser } from "@/provider/auth";
import { SUBSCRIPTION_PLANS, TRIAL_PLAN, computePlanAmountInr } from "@/constants/subscription";
import { cn } from "@/lib/utils";

const PLAN_ICONS = {
  starter: Zap,
  growth: Crown,
  enterprise: Building2,
};

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function formatDate(raw) {
  if (!raw) return "—";
  try {
    return new Date(raw).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function SubscriptionManagement() {
  const router = useRouter();
  const notify = useNotification();
  const queryClient = useQueryClient();
  const { signOut } = useAuthUser();

  const [billingCycle, setBillingCycle] = useState("monthly");
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const [showMorePlans, setShowMorePlans] = useState(false);
  const [selectedCheckoutPlan, setSelectedCheckoutPlan] = useState("trial");
  const [planMenuOpen, setPlanMenuOpen] = useState(false);
  const [isWideScreen, setIsWideScreen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsWideScreen(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["admin-subscription"],
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const res = await axios.get("/api/admin/subscription");
      return res?.data?.data || {};
    },
  });

  const subscription = data?.subscription || {};
  const org = data?.organization || {};

  const logMetaAppEvent = (eventName, valueInInr = 0) => {
    try {
      if (typeof window === "undefined") return;
      const numericValue = Number(valueInInr) || 0;
      const bridge = window.AndroidMetaEvents;
      if (bridge && typeof bridge.logEvent === "function") {
        bridge.logEvent(eventName, numericValue, "INR");
      }
      if (typeof window.fbq === "function") {
        const fbqName =
          eventName === "fb_mobile_purchase"
            ? "Purchase"
            : eventName === "fb_mobile_initiated_checkout"
              ? "InitiateCheckout"
              : eventName;
        window.fbq(
          "track",
          fbqName,
          numericValue > 0 ? { value: numericValue, currency: "INR" } : {}
        );
      }
    } catch {
      // Ignore analytics errors
    }
  };

  const handleCheckout = async (planId) => {
    try {
      setProcessingPlanId(planId);

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        notify.error("Failed to load Razorpay Checkout. Check your internet connection.");
        setProcessingPlanId(null);
        return;
      }

      const initRes = await axios.post("/api/admin/subscription/create", {
        planId,
        billingCycle,
        organizationName: org.name,
      });

      const initData = initRes?.data?.data || {};
      const { mode, subscriptionId, orderId, amount, keyId, razorpayPlanId, planName } = initData;
      const amountInInr = Number(amount) > 0 ? Number(amount) / 100 : 0;

      const logoUrl =
        typeof window !== "undefined" && window.location.origin.startsWith("https://")
          ? `${window.location.origin}/assets/icons/hrbook-logo.png`
          : "https://app.hrbook.in/assets/icons/hrbook-logo.png";

      const options = {
        key: keyId,
        name: "HRBook.in",
        description: `${planName} Plan (${billingCycle === "annual" ? "Annual" : "Monthly"})`,
        image: logoUrl,
        ...(mode === "subscription"
          ? { subscription_id: subscriptionId }
          : { order_id: orderId, amount, currency: "INR" }),
        prefill: {
          name: org.name || "",
          email: org.email || "",
          contact: org.phone || "",
        },
        config: {
          display: {
            blocks: {
              upi: {
                name: "Pay via UPI",
                instruments: [
                  {
                    method: "upi",
                    flows: ["intent", "collect", "qr"],
                  },
                ],
              },
            },
            sequence: ["block.upi"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        theme: {
          color: "#ec694b",
        },
        handler: async (response) => {
          try {
            const verifyRes = await axios.post("/api/admin/subscription/verify", {
              ...response,
              planId,
              billingCycle,
              razorpayPlanId: razorpayPlanId || "",
            });
            notify.success(verifyRes?.data?.message || "Subscription activated!");
            posthog.capture("subscription_payment_completed", {
              plan_id: planId,
              billing_cycle: billingCycle,
              amount_inr: amountInInr,
            });
            logMetaAppEvent("fb_mobile_purchase", amountInInr);
            logMetaAppEvent(planId === "trial_9" ? "StartTrial" : "Subscribe", amountInInr);
            await queryClient.invalidateQueries({ queryKey: ["admin-subscription"] });
            await refetch();
          } catch (verifyErr) {
            notify.error(
              verifyErr?.response?.data?.message || "Payment verification failed."
            );
          } finally {
            setProcessingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessingPlanId(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        notify.error(resp?.error?.description || "Payment failed. Please try again.");
        setProcessingPlanId(null);
      });
      posthog.capture("subscription_checkout_started", {
        plan_id: planId,
        billing_cycle: billingCycle,
        amount_inr: amountInInr,
      });
      logMetaAppEvent("fb_mobile_initiated_checkout", amountInInr);
      rzp.open();
    } catch (err) {
      notify.error(err?.response?.data?.message || "Could not start payment.");
      setProcessingPlanId(null);
    }
  };

  const paymentHistory = Array.isArray(subscription.paymentHistory)
    ? subscription.paymentHistory
    : [];

  const isTrialPending = subscription.status === "PENDING_TRIAL" && !subscription.trialUsed;
  const isPaywallMode =
    isTrialPending ||
    subscription.status === "EXPIRED" ||
    subscription.status === "CANCELLED" ||
    subscription.hasActiveAccess === false;
  const isMobileTrialView =
    isPaywallMode && isTrialPending && !showMorePlans && !isWideScreen;
  const shouldShowPlanGrid = !isMobileTrialView;

  const handleLogout = async () => {
    await signOut();
    router.replace("/sign-in");
  };

  const planOptions = [
    {
      id: "trial",
      title: "3-Day Trial",
      meta: `Up to ${TRIAL_PLAN.maxEmployees} staff`,
      amount: TRIAL_PLAN.trialPrice,
      icon: Sparkles,
      badge: "₹9 Offer",
      iconClass: "bg-primary/10 text-primary",
    },
    ...SUBSCRIPTION_PLANS.map((plan) => ({
      id: plan.id,
      title: plan.title,
      meta: `Up to ${plan.maxEmployees} staff`,
      amount: computePlanAmountInr(plan, billingCycle),
      icon: PLAN_ICONS[plan.id] || Zap,
      badge: plan.isPopular ? "Popular" : null,
      iconClass:
        plan.id === "growth"
          ? "bg-violet-500/12 text-violet-600 dark:text-violet-400"
          : plan.id === "enterprise"
            ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
            : "bg-orange-500/12 text-orange-600 dark:text-orange-400",
    })),
  ];
  const activeOption =
    planOptions.find((opt) => opt.id === selectedCheckoutPlan) || planOptions[0];
  const ActiveBtnIcon = activeOption.icon;

  const renderPlanActionRow = (className = "") => (
    <div className={cn("grid grid-cols-2 md:grid-cols-[200px_1fr] gap-2.5", className)}>
      {/* Left: Plan Selector Dropdown */}
      <div className="relative min-w-0">
        {planMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setPlanMenuOpen(false)}
            />
            <div className="absolute bottom-full left-0 mb-2 w-72 sm:w-80 z-30 rounded-sm border border-border bg-white dark:bg-zinc-900 shadow-xl p-1.5 space-y-1">
              <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Choose a plan
              </p>
              {planOptions.map((opt) => {
                const isSelected = opt.id === activeOption.id;
                const OptIcon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedCheckoutPlan(opt.id);
                      setPlanMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-sm text-left transition-colors cursor-pointer",
                      isSelected
                        ? "bg-primary/[0.08] ring-1 ring-primary/30 text-foreground"
                        : "hover:bg-muted/60 text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "size-7 rounded-sm flex items-center justify-center shrink-0",
                          opt.iconClass
                        )}
                      >
                        <OptIcon className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold truncate">{opt.title}</p>
                          {opt.badge && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-sm bg-primary/12 text-primary leading-tight">
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-muted-foreground truncate">
                          {opt.meta}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-extrabold tabular-nums">
                        ₹{opt.amount.toLocaleString("en-IN")}
                      </span>
                      {isSelected && <Check className="size-3.5 text-primary" />}
                    </div>
                  </button>
                );
              })}
              <div className="pt-1 mt-1 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => {
                    setPlanMenuOpen(false);
                    setShowMorePlans(true);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-sm text-[11px] font-semibold text-primary hover:bg-primary/5 cursor-pointer"
                >
                  <span>Compare all plans</span>
                  <ArrowRight className="size-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={() => setPlanMenuOpen((prev) => !prev)}
          className="w-full h-11 px-2.5 rounded-sm border-border/80 bg-slate-50/70 dark:bg-zinc-900 hover:bg-slate-100/80 justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                "size-7 rounded-sm flex items-center justify-center shrink-0",
                activeOption.iconClass
              )}
            >
              <ActiveBtnIcon className="size-3.5" />
            </span>
            <div className="text-left min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground leading-none">
                Plan
              </p>
              <p className="text-xs font-bold text-foreground truncate leading-tight mt-0.5">
                {activeOption.title}
              </p>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground shrink-0 transition-transform",
              planMenuOpen && "rotate-180"
            )}
          />
        </Button>
      </div>

      {/* Right: Pay Selected Amount */}
      <Button
        type="button"
        disabled={Boolean(processingPlanId)}
        onClick={() => handleCheckout(activeOption.id)}
        className="w-full h-11 px-3 rounded-sm text-xs sm:text-[13px] font-bold cursor-pointer gap-1.5 shadow-sm shadow-primary/25"
      >
        {processingPlanId === activeOption.id ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <>
            <span>Pay ₹{activeOption.amount.toLocaleString("en-IN")}</span>
            <ArrowRight className="size-4 shrink-0" />
          </>
        )}
      </Button>
    </div>
  );

  const innerContent = (
    <>
        {/* ── Header + Billing Toggle ──────────────────────────────────────── */}
        {(!isPaywallMode || !isMobileTrialView) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border/40">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 sm:size-10 rounded-sm bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <CreditCard className="size-4.5 sm:size-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                  Choose Your Plan
                </h2>
                <p className="text-[11px] text-muted-foreground truncate">
                  Simple pricing · Upgrade anytime with Razorpay
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="sm:hidden h-8 w-8 p-0 rounded-sm border-border/60 cursor-pointer shrink-0"
              title="Refresh subscription"
            >
              <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
            </Button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-sm border border-border/60 bg-slate-50/70 dark:bg-zinc-800/60">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={cn(
                  "px-3 py-1.5 rounded-sm text-xs font-semibold transition-all cursor-pointer text-center",
                  billingCycle === "monthly"
                    ? "bg-white dark:bg-zinc-900 text-foreground shadow-xs border border-border/50"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("annual")}
                className={cn(
                  "px-3 py-1.5 rounded-sm text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5",
                  billingCycle === "annual"
                    ? "bg-white dark:bg-zinc-900 text-foreground shadow-xs border border-border/50"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>Annual</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 leading-none">
                  -20%
                </span>
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="hidden sm:inline-flex h-8.5 w-8.5 p-0 rounded-sm border-border/60 cursor-pointer shrink-0"
              title="Refresh subscription"
            >
              <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
            </Button>
          </div>
          </div>
        )}

        {/* ── Trial / Expiry Action Banner ─────────────────────────────────── */}
        {subscription.status === "PENDING_TRIAL" && !subscription.trialUsed && (
          isMobileTrialView ? (() => {
            const activePlanObj = SUBSCRIPTION_PLANS.find((p) => p.id === selectedCheckoutPlan);
            const isTrialSelected = !activePlanObj || selectedCheckoutPlan === "trial";
            const ActiveIcon = isTrialSelected
              ? Sparkles
              : PLAN_ICONS[activePlanObj.id] || Zap;
            const displayPrice = isTrialSelected
              ? TRIAL_PLAN.trialPrice
              : computePlanAmountInr(activePlanObj, billingCycle);
            const displayFeatures = isTrialSelected
              ? [
                  "Face & Geo Attendance",
                  "Auto Payroll & Payslips",
                  "Leaves & Advances",
                  "TL Roles & Team",
                  "Shifts & Corrections",
                  "Offer Letters & Reports",
                  "Departments & Holidays",
                  "Web & Android App",
                ]
              : activePlanObj.features || [];

            const planBannerImages = {
              trial: "/assets/images/pricing-trial-banner.jpg",
              starter: "/assets/images/pricing-trial-banner.jpg",
              growth: "/assets/images/pricing-trial-banner.jpg",
              enterprise: "/assets/images/pricing-trial-banner.jpg",
            };
            const bannerImageSrc =
              planBannerImages[activePlanObj?.id || "trial"] ||
              "/assets/images/pricing-trial-banner.jpg";

            return (
              <div className="rounded-sm border border-border/70 bg-white dark:bg-zinc-900 shadow-sm md:shadow-md overflow-hidden md:max-w-2xl md:mx-auto">
                <div className="md:hidden w-full border-b border-border/50 bg-[#de684b] flex">
                  <Image
                    src={bannerImageSrc}
                    alt={`HrBook.in — ${isTrialSelected ? "Start trial at just ₹9" : `${activePlanObj.title} Plan`}`}
                    width={1024}
                    height={1024}
                    className="w-full h-auto max-h-[320px] object-cover object-center"
                    priority
                    unoptimized
                  />
                </div>

                <div className="p-4 sm:p-6 lg:p-7 space-y-4 flex flex-col justify-between bg-gradient-to-b from-primary/[0.03] via-white to-white dark:from-primary/[0.06] dark:via-zinc-900 dark:to-zinc-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-sm bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        <ActiveIcon className="size-3" />
                        <span>
                          {isTrialSelected
                            ? "3-Day Full Trial"
                            : activePlanObj.isPopular
                              ? "Most Popular"
                              : activePlanObj.title}
                        </span>
                      </span>
                      {isTrialSelected && (
                        <span className="inline-flex items-center rounded-sm bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          Save ₹{TRIAL_PLAN.recurringPrice - TRIAL_PLAN.trialPrice}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-sm border border-border/60 bg-slate-50 dark:bg-zinc-800 px-2 py-0.5 text-[10.5px] font-semibold text-foreground">
                      <Users className="size-3 text-primary" />
                      <span>
                        {isTrialSelected
                          ? `Up to ${TRIAL_PLAN.maxEmployees} Staff`
                          : `Up to ${activePlanObj.maxEmployees} Staff`}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-3 flex-wrap border-b border-border/40 pb-3.5">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold tracking-tight text-foreground tabular-nums">
                        ₹{displayPrice.toLocaleString("en-IN")}
                      </span>
                      {isTrialSelected && (
                        <span className="text-sm font-medium text-muted-foreground line-through">
                          ₹{TRIAL_PLAN.recurringPrice}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-muted-foreground">
                        {isTrialSelected
                          ? "/ 3 days"
                          : billingCycle === "annual"
                            ? "/ year"
                            : "/ month"}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-muted-foreground">
                      {isTrialSelected
                        ? `Then ₹${TRIAL_PLAN.recurringPrice}/mo · Cancel anytime`
                        : activePlanObj.description}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                        Everything Included
                      </p>
                      {!isTrialSelected && (
                        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-sm border border-border/60 bg-slate-50 dark:bg-zinc-800">
                          <button
                            type="button"
                            onClick={() => setBillingCycle("monthly")}
                            className={cn(
                              "px-2 py-0.5 rounded-sm text-[10px] font-semibold cursor-pointer transition-colors",
                              billingCycle === "monthly"
                                ? "bg-white dark:bg-zinc-900 text-foreground shadow-2xs"
                                : "text-muted-foreground"
                            )}
                          >
                            Monthly
                          </button>
                          <button
                            type="button"
                            onClick={() => setBillingCycle("annual")}
                            className={cn(
                              "px-2 py-0.5 rounded-sm text-[10px] font-semibold cursor-pointer transition-colors",
                              billingCycle === "annual"
                                ? "bg-white dark:bg-zinc-900 text-foreground shadow-2xs"
                                : "text-muted-foreground"
                            )}
                          >
                            Annual -20%
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {displayFeatures.map((item) => (
                        <div
                          key={item}
                          className="flex items-center gap-2 rounded-sm border border-border/50 bg-slate-50/70 dark:bg-zinc-800/50 px-2.5 py-2 text-[11px] font-semibold text-foreground/90"
                        >
                          <span className="size-4 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Check className="size-2.5 stroke-[2.5]" />
                          </span>
                          <span className="leading-tight">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="hidden md:block pt-3 border-t border-border/40 space-y-2">
                    {renderPlanActionRow()}
                    <p className="flex items-center justify-center gap-1 text-[10.5px] text-muted-foreground">
                      <ShieldCheck className="size-3.5 text-emerald-600 shrink-0" />
                      <span>Secured by Razorpay · UPI, Cards &amp; Netbanking</span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })() : (
            <div className="p-3.5 sm:p-4 rounded-sm border border-primary/30 bg-primary/[0.04] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="size-8 rounded-sm bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-foreground">
                    Start your 3-Day Trial for just ₹{TRIAL_PLAN.trialPrice}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Unlock full HRBook access for 3 days (up to 10 employees). After 3 days, continue on Starter at ₹{TRIAL_PLAN.recurringPrice}/month.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={Boolean(processingPlanId)}
                onClick={() => handleCheckout("trial")}
                className="h-9 px-4 rounded-sm text-xs font-bold cursor-pointer shrink-0 gap-1.5"
              >
                {processingPlanId === "trial" ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Sparkles className="size-3.5" />
                )}
                <span>Pay ₹{TRIAL_PLAN.trialPrice} &amp; Start 3-Day Trial</span>
              </Button>
            </div>
          )
        )}

        {(subscription.status === "EXPIRED" || subscription.status === "CANCELLED") && (
          <div className="p-3.5 sm:p-4 rounded-sm border border-rose-500/30 bg-rose-500/5 flex items-start gap-2.5">
            <AlertCircle className="size-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300">
                Your 3-Day Trial Has Ended
              </p>
              <p className="text-[11px] text-rose-600/90 dark:text-rose-400/90 mt-0.5">
                Please choose <strong>Starter (₹499/mo)</strong> or another plan below to continue using HRBook.
              </p>
            </div>
          </div>
        )}

        {/* ── Plan Cards Grid ──────────────────────────────────────────────── */}
        {shouldShowPlanGrid && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const PlanIcon = PLAN_ICONS[plan.id] || Zap;
            const isCurrent =
              subscription.planId === plan.id && subscription.status === "ACTIVE";
            const totalInr = computePlanAmountInr(plan, billingCycle);
            const perMonthInr =
              billingCycle === "annual" ? Math.round(plan.price * 0.8) : plan.price;
            const isBusy = processingPlanId === plan.id;

            return (
              <div
                key={plan.id}
                className={cn(
                  "relative rounded-sm border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all overflow-hidden",
                  plan.isPopular
                    ? "border-primary/60 bg-gradient-to-b from-primary/[0.04] to-transparent shadow-sm ring-1 ring-primary/15"
                    : "border-border/70 bg-card hover:border-border"
                )}
              >
                {plan.isPopular && (
                  <div className="absolute inset-x-0 top-0 h-1 bg-primary" />
                )}

                <div className="space-y-3.5">
                  {/* Top Icon + Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          "size-9 rounded-sm flex items-center justify-center shrink-0 border",
                          plan.isPopular
                            ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                            : "bg-muted/60 text-foreground border-border/60"
                        )}
                      >
                        <PlanIcon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                          {plan.title}
                        </h4>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground mt-0.5">
                          <Users className="size-3 shrink-0" />
                          {plan.billingCycleLabel}
                        </span>
                      </div>
                    </div>

                    {plan.badge && (
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-sm border shrink-0",
                          plan.isPopular
                            ? "bg-primary/10 text-primary border-primary/25"
                            : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                        )}
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {plan.description}
                  </p>

                  {/* Price Block */}
                  <div className="p-3 rounded-sm bg-muted/30 border border-border/50">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight tabular-nums">
                        ₹{perMonthInr.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-muted-foreground font-medium">/ month</span>
                      {billingCycle === "annual" && (
                        <span className="text-xs text-muted-foreground/70 line-through tabular-nums ml-1">
                          ₹{plan.price.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {billingCycle === "annual"
                        ? `₹${totalInr.toLocaleString("en-IN")} billed yearly (20% off)`
                        : "Billed monthly · Cancel anytime"}
                    </p>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-2 pt-1">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-foreground/90"
                      >
                        <span className="size-4 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="size-2.5 stroke-[2.5]" />
                        </span>
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  type="button"
                  variant={isCurrent ? "outline" : plan.isPopular ? "default" : "outline"}
                  disabled={Boolean(processingPlanId) || isCurrent}
                  onClick={() => handleCheckout(plan.id)}
                  className={cn(
                    "w-full h-10 rounded-sm text-xs font-bold cursor-pointer gap-1.5 transition-all",
                    plan.isPopular && !isCurrent
                      ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
                      : "hover:bg-muted"
                  )}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : isCurrent ? (
                    <>
                      <ShieldCheck className="size-3.5 text-emerald-600" />
                      <span>Current Active Plan</span>
                    </>
                  ) : (
                    <>
                      <span>Get {plan.title}</span>
                      <ArrowRight className="size-3.5" />
                    </>
                  )}
                </Button>
              </div>
            );
          })}
          </div>
        )}

        {/* ── Payment History ──────────────────────────────────────────────── */}
        {paymentHistory.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-border/40">
            <div className="flex items-center gap-2">
              <Receipt className="size-4 text-muted-foreground" />
              <h3 className="text-xs sm:text-sm font-bold text-foreground">Payment History</h3>
            </div>

            {/* Mobile Cards */}
            <div className="sm:hidden space-y-2">
              {paymentHistory.map((item, idx) => (
                <div
                  key={item.paymentId || idx}
                  className="p-3 rounded-sm border border-border/60 bg-muted/20 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {item.planName || item.planId} ({item.billingCycle || "monthly"})
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono truncate mt-0.5">
                      {formatDate(item.paidAt)} · {item.paymentId || "—"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-foreground tabular-nums">
                      ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="size-2.5" />
                      {item.status || "CAPTURED"}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block border border-border/70 rounded-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border/70 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 px-3.5">Date</th>
                      <th className="py-2.5 px-3">Plan</th>
                      <th className="py-2.5 px-3">Payment ID</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {paymentHistory.map((item, idx) => (
                      <tr key={item.paymentId || idx} className="hover:bg-muted/20">
                        <td className="py-2.5 px-3.5 whitespace-nowrap text-muted-foreground">
                          {formatDate(item.paidAt)}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-foreground">
                          {item.planName || item.planId} ({item.billingCycle || "monthly"})
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-muted-foreground">
                          {item.paymentId || "—"}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-foreground tabular-nums">
                          ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10.5px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                            <CheckCircle2 className="size-3" />
                            {item.status || "CAPTURED"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
    </>
  );

  if (isPaywallMode) {
    return (
      <div className="h-[100dvh] w-full bg-white md:bg-slate-50/90 dark:bg-zinc-950 flex flex-col overflow-hidden">
        <header className="sticky top-0 z-30 pt-safe min-h-14 w-full border-b border-border/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 py-2 min-w-0">
            {showMorePlans && isTrialPending && !isWideScreen && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowMorePlans(false)}
                className="h-8.5 w-8.5 p-0 rounded-sm border-border/60 cursor-pointer shrink-0"
                title="Back to ₹9 Trial"
              >
                <ArrowLeft className="size-4" />
              </Button>
            )}
            <div className="size-9 rounded-sm overflow-hidden border border-border/50 shrink-0 bg-primary">
              <Image
                src={org.logo || "/assets/icons/hrbook-logo.png?v=2"}
                alt={org.name || "HrBook.in"}
                width={36}
                height={36}
                className="size-full object-cover"
                priority
                unoptimized
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground tracking-tight truncate">
                {org.name || "HrBook.in"}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {isTrialPending ? "Activate 3-Day Trial" : "Subscription Required"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="h-8.5 w-8.5 p-0 rounded-sm border-border/60 cursor-pointer"
              title="Refresh subscription"
            >
              <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="h-8.5 px-2.5 sm:px-3 rounded-sm text-xs font-semibold text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span>Logout</span>
            </Button>
          </div>
        </header>

        <main
          className={cn(
            "flex-1 min-h-0 overflow-y-auto overscroll-contain w-full",
            isMobileTrialView && "md:flex md:items-center"
          )}
        >
          <div className="w-full max-w-5xl mx-auto px-4 py-4 sm:py-6 md:py-8">
            <div
              className={cn(
                "space-y-5 min-w-0",
                !isMobileTrialView &&
                  "md:bg-white md:dark:bg-zinc-900 md:p-6 md:rounded-sm md:border md:border-border/60 md:shadow-xs"
              )}
            >
              {innerContent}
            </div>
          </div>
        </main>

        {isMobileTrialView && (
          <div className="md:hidden shrink-0 z-20 border-t border-border/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)]">
            <div className="w-full max-w-4xl mx-auto">
              {renderPlanActionRow()}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-sm border-y sm:border border-border/50 shadow-xs space-y-5 min-w-0">
        {innerContent}
      </div>
    </div>
  );
}
