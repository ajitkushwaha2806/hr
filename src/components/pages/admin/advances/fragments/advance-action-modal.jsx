"use client";

import { useState } from "react";
import { X, BadgeCheck, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdvanceActionModal({
  isOpen,
  mode, // "DISBURSE" | "REJECT"
  request,
  onClose,
  onConfirm,
  isSubmitting = false,
}) {
  const [disbursementRef, setDisbursementRef] = useState("");
  const [adminRemarks, setAdminRemarks] = useState("");
  const [error, setError] = useState("");

  if (!isOpen || !request) return null;

  const isDisburse = mode === "DISBURSE";

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!isDisburse && !adminRemarks.trim()) {
      setError("Please enter a reason for rejecting this advance request.");
      return;
    }

    onConfirm({
      advanceId: request._id,
      action: isDisburse ? "DISBURSE" : "REJECT",
      disbursementRef: disbursementRef.trim(),
      adminRemarks: adminRemarks.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-zinc-900 rounded-t-xl sm:rounded-md border border-border/60 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border/50 bg-slate-50/70 dark:bg-zinc-900/80">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`size-8 rounded-md flex items-center justify-center shrink-0 ${
                isDisburse
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-rose-500/10 text-rose-600"
              }`}
            >
              {isDisburse ? <BadgeCheck className="size-4" /> : <XCircle className="size-4" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-foreground truncate">
                {isDisburse ? "Mark Advance Disbursed" : "Reject Advance Request"}
              </h3>
              <p className="text-[11px] text-muted-foreground truncate">
                {request.employeeName} · ₹{Number(request.amount || 0).toLocaleString("en-IN")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {isDisburse && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                UTR / Transaction Reference <span className="font-normal text-muted-foreground">(Optional)</span>
              </label>
              <input
                type="text"
                value={disbursementRef}
                onChange={(e) => setDisbursementRef(e.target.value)}
                placeholder="e.g. UTR42910482910 or Cash"
                className="w-full h-9 px-3 text-xs font-mono rounded-md border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">
              {isDisburse ? "Admin Note (Optional)" : "Rejection Reason *"}
            </label>
            <textarea
              rows={3}
              value={adminRemarks}
              onChange={(e) => setAdminRemarks(e.target.value)}
              placeholder={
                isDisburse
                  ? "Add payout or deduction note..."
                  : "Explain why this advance request cannot be approved..."
              }
              className="w-full text-xs p-2.5 rounded-md border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/25 resize-none"
              required={!isDisburse}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-8.5 px-3.5 rounded-md text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              variant={isDisburse ? "default" : "destructive"}
              className="h-8.5 px-3.5 rounded-md text-xs font-semibold gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : isDisburse ? (
                <span>Confirm Disbursement</span>
              ) : (
                <span>Reject Request</span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

