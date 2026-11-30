"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, Clock, FileEdit, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { cn } from "@/lib/utils";

const CORRECTION_OPTIONS = [
  { value: "PRESENT", label: "Present", icon: CheckCircle2 },
  { value: "HALF_DAY", label: "Half Day", icon: Clock },
];
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

function getTodayIst() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function CorrectionFormBody({
  defaultDate,
  currentStatus,
  isSubmitting,
  onClose,
  onSubmit,
}) {
  const todayStr = getTodayIst();
  const [date, setDate] = useState(() => defaultDate || todayStr);
  const [requestedStatus, setRequestedStatus] = useState("PRESENT");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!date) {
      setError("Please select the attendance date.");
      return;
    }
    if (date > todayStr) {
      setError("Cannot request correction for a future date.");
      return;
    }
    if (reason.trim().length < 5) {
      setError("Please enter a reason (at least 5 characters).");
      return;
    }

    onSubmit({
      date,
      currentStatus,
      requestedStatus,
      reason: reason.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 space-y-5">
        {error && (
          <div className="p-3 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        <FloatingField
          id="correction-date"
          label="Attendance Date *"
          icon={Calendar}
          type="date"
          max={todayStr}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          labelBgClassName="bg-white dark:bg-zinc-950"
          required
        />

        <div className="grid grid-cols-2 gap-2.5">
          {CORRECTION_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = requestedStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRequestedStatus(opt.value)}
                className={cn(
                  "h-10 px-2 rounded-md border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-slate-50/70 dark:bg-zinc-900 border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <FloatingField
          id="correction-reason"
          label="Reason for Correction *"
          labelBgClassName="bg-white dark:bg-zinc-950"
        >
          <textarea
            id="correction-reason"
            rows={6}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why your attendance needs correction (e.g. forgot to punch out, GPS issue, client site visit)..."
            className="w-full min-h-[150px] bg-transparent border-0 focus:outline-none focus:ring-0 p-3 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/70 resize-none"
            required
          />
        </FloatingField>
      </div>

      <div className="shrink-0 border-t border-border/50 bg-white/95 dark:bg-zinc-950/95 px-4 sm:px-6 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
          className="h-11 rounded-md text-xs font-semibold cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 rounded-md text-xs font-bold gap-1.5 cursor-pointer shadow-sm"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Submitting...</span>
            </>
          ) : (
            <>
              <Send className="size-3.5" />
              <span>Submit Request</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

export default function RequestCorrectionSheet({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  defaultDate = "",
  currentStatus = "",
}) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full h-[100dvh] max-w-none sm:max-w-lg p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        <SheetHeader className="px-4 sm:px-6 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-3.5 pr-12 border-b border-border/40 shrink-0">
          <SheetTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
            <span className="size-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileEdit className="size-4" />
            </span>
            <span>Request Correction</span>
          </SheetTitle>
        </SheetHeader>

        {isOpen && (
          <CorrectionFormBody
            key={defaultDate || "today"}
            defaultDate={defaultDate}
            currentStatus={currentStatus}
            isSubmitting={isSubmitting}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
