"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Send,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { FloatingField } from "@/components/ui/floating-field";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

export function ApplyLeaveModal({
  isOpen,
  onClose,
  quota,
  onSubmit,
  isSubmitting,
}) {
  const [leaveType, setLeaveType] = useState("Casual Leave");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDaySession, setHalfDaySession] = useState("FIRST_HALF");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const handleStartDateChange = (val) => {
    setStartDate(val);
    if (!endDate || endDate < val || isHalfDay) {
      setEndDate(val);
    }
  };

  const handleToggleHalfDay = (value) => {
    setIsHalfDay(value);
    if (value && startDate) {
      setEndDate(startDate);
    }
  };

  let calculatedDays = 1;
  if (isHalfDay) {
    calculatedDays = 0.5;
  } else if (startDate && endDate) {
    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start) {
      const diffDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      calculatedDays = diffDays;
    }
  }

  const availableBalance = quota?.availableBalance ?? 2;
  const isOverQuota = leaveType === "Casual Leave" && calculatedDays > availableBalance;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!startDate) return;

    const dayType = isHalfDay ? halfDaySession : "FULL_DAY";
    const finalEndDate = isHalfDay ? startDate : endDate || startDate;

    onSubmit({
      startDate,
      endDate: finalEndDate,
      dayType,
      reason: reason.trim(),
      type: leaveType,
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
            Apply for Leave
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5 truncate">
            Monthly Balance: {availableBalance}d remaining
          </SheetDescription>
        </SheetHeader>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
            {/* Leave Type Tabs */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                Leave Type
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-muted/50 border border-border/60">
                <button
                  type="button"
                  onClick={() => setLeaveType("Casual Leave")}
                  className={`py-2 px-3 rounded-md text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
                    leaveType === "Casual Leave"
                      ? "bg-card text-foreground shadow-xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="size-2 rounded-full bg-blue-500 shrink-0" />
                  <span>Casual Leave</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeaveType("Loss of Pay")}
                  className={`py-2 px-3 rounded-md text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer ${
                    leaveType === "Loss of Pay"
                      ? "bg-card text-foreground shadow-xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="size-2 rounded-full bg-rose-500 shrink-0" />
                  <span>Loss of Pay</span>
                </button>
              </div>
            </div>

            {/* Duration Toggle (Full Day vs Half Day) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                Duration
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-muted/50 border border-border/60">
                <button
                  type="button"
                  onClick={() => handleToggleHalfDay(false)}
                  className={`py-2 px-3 rounded-md text-xs font-bold transition-all text-center cursor-pointer ${
                    !isHalfDay
                      ? "bg-card text-foreground shadow-xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Full Day
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleHalfDay(true)}
                  className={`py-2 px-3 rounded-md text-xs font-bold transition-all text-center cursor-pointer ${
                    isHalfDay
                      ? "bg-card text-foreground shadow-xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Half Day (0.5d)
                </button>
              </div>

              {/* Half Day Session Picker */}
              {isHalfDay && (
                <div className="grid grid-cols-2 gap-2 pt-1 animate-in fade-in duration-150">
                  <button
                    type="button"
                    onClick={() => setHalfDaySession("FIRST_HALF")}
                    className={`py-2 px-2.5 rounded-md text-[11px] font-semibold border transition-all cursor-pointer ${
                      halfDaySession === "FIRST_HALF"
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-background border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    Morning (1st Half)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHalfDaySession("SECOND_HALF")}
                    className={`py-2 px-2.5 rounded-md text-[11px] font-semibold border transition-all cursor-pointer ${
                      halfDaySession === "SECOND_HALF"
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-background border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    Afternoon (2nd Half)
                  </button>
                </div>
              )}
            </div>

            {/* Date Picker */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                {isHalfDay ? "Select Date" : "Date Range"}
              </label>

              {isHalfDay ? (
                <div>
                  <DatePicker
                    value={startDate}
                    minYear={2026}
                    minDate={new Date(2026, 0, 1)}
                    onChange={(val) => handleStartDateChange(val || "")}
                    placeholder="Select Date"
                    className="w-full h-10 rounded-md border-border bg-background"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <DatePicker
                      value={startDate}
                      minYear={2026}
                      minDate={new Date(2026, 0, 1)}
                      onChange={(val) => handleStartDateChange(val || "")}
                      placeholder="From Date"
                      className="w-full h-10 rounded-md border-border bg-background"
                    />
                  </div>
                  <div>
                    <DatePicker
                      value={endDate}
                      minYear={2026}
                      minDate={startDate ? new Date(`${startDate}T00:00:00`) : new Date(2026, 0, 1)}
                      onChange={(val) => setEndDate(val || "")}
                      placeholder="To Date"
                      className="w-full h-10 rounded-md border-border bg-background"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Reason Input */}
            <FloatingField label="Reason for Leave *" className="pt-1">
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Please explain the reason for your leave request..."
                required
                className="w-full px-3 py-2.5 bg-transparent border-0 text-xs sm:text-sm focus:outline-none focus:ring-0 resize-none placeholder:text-muted-foreground/60 leading-relaxed rounded-md"
              />
            </FloatingField>

            {/* Live Impact Preview */}
            {startDate && (
              <div
                className={`p-2.5 rounded-md border flex items-center justify-between gap-2 text-xs ${
                  isOverQuota
                    ? "bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300"
                    : leaveType === "Loss of Pay"
                    ? "bg-rose-500/5 border-rose-500/20 text-foreground"
                    : "bg-muted/30 border-border text-foreground"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isOverQuota ? (
                    <AlertCircle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  ) : (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <span className="font-semibold text-[11px] truncate">
                    {calculatedDays} Day(s) {leaveType === "Loss of Pay" ? "Unpaid (LOP)" : "Requested"}
                  </span>
                </div>
              </div>
            )}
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
              disabled={isSubmitting || !startDate || !reason.trim() || isOverQuota}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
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
      </SheetContent>
    </Sheet>
  );
}

export default ApplyLeaveModal;
