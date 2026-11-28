"use client";

import { useState, useMemo } from "react";
import { Banknote, Zap, CalendarClock, IndianRupee, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

const PRESET_AMOUNTS = [2000, 5000, 10000, 20000];
const TENURE_OPTIONS = [1, 2, 3, 6];

export default function RequestAdvanceModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  monthlySalary = 0,
  maxRecommended = 0,
}) {
  const [amount, setAmount] = useState("5000");
  const [repaymentMonths, setRepaymentMonths] = useState(1);
  const [urgency, setUrgency] = useState("NORMAL");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const numericAmount = Number(amount) || 0;
  const monthlyEmi = useMemo(() => {
    if (!numericAmount || !repaymentMonths) return 0;
    return Math.ceil(numericAmount / repaymentMonths);
  }, [numericAmount, repaymentMonths]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!numericAmount || numericAmount < 100) {
      setError("Please enter an amount of at least ₹100.");
      return;
    }
    if (reason.trim().length < 3) {
      setError("Please enter a brief reason for your advance request.");
      return;
    }
    onSubmit({
      amount: numericAmount,
      repaymentMonths,
      urgency,
      reason: reason.trim(),
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        <SheetHeader className="px-4 sm:px-6 py-3.5 sm:py-4 pr-12 border-b border-border/40 shrink-0">
          <SheetTitle className="text-base sm:text-lg font-bold text-foreground truncate">
            Request Salary Advance
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5 truncate">
            Submit an advance request for admin approval &amp; payout
          </SheetDescription>
        </SheetHeader>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
          {error && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {/* Amount Input + Presets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-foreground">
                Advance Amount (₹)
              </label>
              {maxRecommended > 0 && (
                <span className="text-[11px] font-medium text-muted-foreground">
                  Suggested max: <strong className="text-foreground">₹{maxRecommended.toLocaleString("en-IN")}</strong>
                </span>
              )}
            </div>

            <FloatingField
              label="Advance Amount (₹) *"
              icon={IndianRupee}
              type="number"
              min="100"
              step="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount (e.g. 5000)"
              inputClassName="font-bold font-mono"
              required
            />

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                    Number(amount) === preset
                      ? "bg-primary/10 border-primary/40 text-primary"
                      : "bg-muted/40 border-border/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  ₹{preset.toLocaleString("en-IN")}
                </button>
              ))}
              {maxRecommended > 0 && !PRESET_AMOUNTS.includes(maxRecommended) && (
                <button
                  type="button"
                  onClick={() => setAmount(String(maxRecommended))}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                    Number(amount) === maxRecommended
                      ? "bg-primary/10 border-primary/40 text-primary"
                      : "bg-muted/40 border-border/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  50% Salary (₹{maxRecommended.toLocaleString("en-IN")})
                </button>
              )}
            </div>

            {monthlySalary > 0 && numericAmount > maxRecommended && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                Note: This exceeds 50% of your monthly salary (₹{monthlySalary.toLocaleString("en-IN")}) and may require extra admin review.
              </p>
            )}
          </div>

          {/* Repayment Plan */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <CalendarClock className="size-3.5 text-primary" />
              <span>Repayment Tenure (Salary Deduction)</span>
            </label>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {TENURE_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setRepaymentMonths(m)}
                  className={`h-9 px-1.5 sm:px-2 rounded-md text-[11px] sm:text-xs font-semibold border min-w-0 truncate transition-all cursor-pointer ${
                    repaymentMonths === m
                      ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                      : "bg-muted/30 border-border/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {m} {m === 1 ? "Mo" : "Mos"}
                </button>
              ))}
            </div>
            {numericAmount >= 100 && (
              <div className="px-3 py-2 rounded-md bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Estimated monthly deduction</span>
                <span className="font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ₹{monthlyEmi.toLocaleString("en-IN")}/mo × {repaymentMonths}
                </span>
              </div>
            )}
          </div>

          {/* Urgency */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground">Priority / Urgency</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setUrgency("NORMAL")}
                className={`py-2 px-3 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                  urgency === "NORMAL"
                    ? "bg-background border-primary text-foreground ring-1 ring-primary/30"
                    : "bg-muted/30 border-border/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                Normal Request
              </button>
              <button
                type="button"
                onClick={() => setUrgency("URGENT")}
                className={`py-2 px-3 rounded-md text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  urgency === "URGENT"
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300"
                    : "bg-muted/30 border-border/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                <Zap className="size-3.5 text-amber-500" />
                <span>Urgent Need</span>
              </button>
            </div>
          </div>

          {/* Reason */}
          <FloatingField label="Reason for Advance *" className="pt-1">
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly explain why you need this salary advance..."
              className="w-full text-xs sm:text-sm p-3 bg-transparent border-0 focus:outline-none focus:ring-0 resize-none rounded-md"
              required
            />
          </FloatingField>

          </div>

          {/* Sticky Actions Footer */}
          <div className="px-4 py-2.5 sm:px-6 sm:py-3 border-t border-border/40 bg-muted/20 grid grid-cols-2 gap-2.5 shrink-0 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] sm:pb-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Banknote className="size-3.5" />
                  <span>Submit Request</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

