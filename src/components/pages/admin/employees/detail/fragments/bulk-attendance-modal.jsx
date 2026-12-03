"use client";

import React, { useState, useMemo } from "react";
import axios from "axios";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  XCircle,
  Coffee,
  Sparkles,
  RotateCcw,
  Calendar,
  Loader2,
  Ban,
  X,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Asset } from "@/components/common/Asset";
import useNotification from "@/store/hooks/useNotification";
import { cn } from "@/lib/utils";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const STATUS_OPTIONS = [
  {
    value: "PRESENT",
    label: "Present",
    icon: CheckCircle2,
    activeCls: "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/30",
  },
  {
    value: "HALF_DAY",
    label: "Half Day",
    icon: Clock,
    activeCls: "border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/30",
  },
  {
    value: "ABSENT",
    label: "Absent",
    icon: XCircle,
    activeCls: "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/30",
  },
  {
    value: "CASUAL_LEAVE",
    label: "Casual Leave",
    icon: Calendar,
    activeCls: "border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/30",
  },
  {
    value: "LOP",
    label: "Loss of Pay",
    icon: Ban,
    activeCls: "border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300 ring-1 ring-orange-500/30",
  },
  {
    value: "HOLIDAY",
    label: "Holiday",
    icon: Sparkles,
    activeCls: "border-purple-500 bg-purple-500/10 text-purple-700 dark:text-purple-300 ring-1 ring-purple-500/30",
  },
  {
    value: "WEEKLY_OFF",
    label: "Weekly Off",
    icon: Coffee,
    activeCls: "border-slate-500 bg-slate-500/10 text-slate-700 dark:text-slate-300 ring-1 ring-slate-500/30",
  },
  {
    value: "RESET",
    label: "Reset Auto",
    icon: RotateCcw,
    activeCls: "border-zinc-500 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 ring-1 ring-zinc-500/30",
  },
];

function getDayStatusDot(item) {
  switch (item?.dayClassification) {
    case "FULL_DAY_PRESENT":
      return "bg-emerald-500";
    case "HALF_DAY_PRESENT":
    case "NO_PUNCH_OUT":
      return "bg-amber-500";
    case "ABSENT":
    case "DOUBLE_PAY_LOSS":
      return "bg-rose-500";
    case "FULL_DAY_CASUAL":
    case "HALF_DAY_CASUAL":
      return "bg-sky-500";
    case "FULL_DAY_LOP":
    case "HALF_DAY_LOP":
      return "bg-orange-500";
    case "HOLIDAY":
      return "bg-purple-500";
    case "WEEKLY_OFF":
      return "bg-slate-400";
    default:
      return "bg-muted-foreground/30";
  }
}

function BulkAttendanceSheetBody({
  employee,
  employeeId,
  year,
  month,
  dailyBreakdown = [],
  onClose,
  onSuccess,
}) {
  const notify = useNotification();
  const queryClient = useQueryClient();

  const [selectedDates, setSelectedDates] = useState([]);
  const [targetStatus, setTargetStatus] = useState("PRESENT");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const monthName = MONTH_NAMES[month - 1] || "Month";
  const fullName =
    `${employee?.firstName || ""} ${employee?.lastName || ""}`.trim() ||
    employee?.name ||
    "Employee";

  const selectedSet = useMemo(() => new Set(selectedDates), [selectedDates]);

  const mondayOffset = useMemo(() => {
    const first = new Date(year, month - 1, 1);
    return (first.getDay() + 6) % 7;
  }, [year, month]);

  const toggleDate = (dateStr) => {
    setSelectedDates((prev) =>
      prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr].sort()
    );
  };

  const selectByPredicate = (predicate) => {
    const matched = dailyBreakdown.filter(predicate).map((d) => d.date);
    setSelectedDates(matched);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedDates.length === 0) {
      notify.warning("Please select at least one day");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await axios.patch(`/api/employees/${employeeId}/attendance`, {
        dates: selectedDates,
        status: targetStatus,
        note: note.trim() || undefined,
      });
      notify.success(
        res?.data?.message || `Updated attendance for ${selectedDates.length} day(s)`
      );
      await queryClient.invalidateQueries({ queryKey: ["payroll-monthly"] });
      await onSuccess?.();
      onClose();
    } catch (err) {
      notify.error(err?.response?.data?.message || "Failed to bulk update attendance");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 w-full">
      <SheetTitle className="sr-only">Bulk Update Attendance</SheetTitle>

      {/* Header */}
      <div className="px-4 sm:px-6 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-3.5 border-b border-border/60 shrink-0 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <CalendarCheck2 className="size-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold leading-tight text-foreground truncate">
              Bulk Update Attendance
            </h3>
            <p className="text-[11px] text-muted-foreground truncate">
              {monthName} {year} · Tap days to select
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md bg-muted/50 border border-border/50">
            <Asset src={employee?.avatar} name={fullName} className="size-6 rounded-md" />
            <span className="text-xs font-semibold text-foreground max-w-[130px] truncate">
              {fullName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            title="Close"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4 min-w-0">
        {/* Quick Select Presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              1. Select Days ({selectedDates.length})
            </span>
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  selectByPredicate(
                    (d) =>
                      !d.isFuture &&
                      d.calendarType === "WORKING_DAY" &&
                      (d.status === "ABSENT" || d.status === "NOT_MARKED")
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20 hover:bg-rose-500/20 cursor-pointer transition-colors"
              >
                All Absent
              </button>
              <button
                type="button"
                onClick={() =>
                  selectByPredicate(
                    (d) =>
                      !d.isFuture &&
                      (d.status === "HALF_DAY" || d.status === "NO_PUNCH_OUT")
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 cursor-pointer transition-colors"
              >
                Half Days
              </button>
              <button
                type="button"
                onClick={() =>
                  selectByPredicate(
                    (d) => !d.isFuture && d.calendarType === "WORKING_DAY"
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/20 cursor-pointer transition-colors"
              >
                Working Days
              </button>
              {selectedDates.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDates([])}
                  className="px-2 py-1 rounded-md text-[11px] font-semibold bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Interactive Calendar Grid */}
          <div className="rounded-xl border border-border/60 p-2 bg-slate-50/40 dark:bg-zinc-900/40">
            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="text-center text-[10px] font-bold uppercase text-muted-foreground py-0.5"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: mondayOffset }).map((_, idx) => (
                <div key={`blank-${idx}`} className="h-9" />
              ))}

              {dailyBreakdown.map((item) => {
                const isSelected = selectedSet.has(item.date);
                const dotCls = getDayStatusDot(item);
                return (
                  <button
                    key={item.date}
                    type="button"
                    onClick={() => toggleDate(item.date)}
                    title={`${item.date} (${item.status})`}
                    className={cn(
                      "relative h-9 rounded-lg border text-xs font-semibold flex flex-col items-center justify-center transition-all cursor-pointer select-none",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : item.isFuture
                          ? "border-border/40 bg-muted/20 text-muted-foreground/60 hover:border-primary/40 hover:text-foreground"
                          : "border-border/60 bg-background text-foreground hover:border-primary/50 hover:bg-primary/5"
                    )}
                  >
                    <span className="leading-none">{item.day}</span>
                    <span
                      className={cn(
                        "size-1.5 rounded-full mt-1",
                        isSelected ? "bg-primary-foreground" : dotCls
                      )}
                    />
                    {isSelected && (
                      <Check className="size-2.5 absolute top-0.5 right-0.5 opacity-90" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Status Selection */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
            2. Target Status
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {STATUS_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = targetStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTargetStatus(opt.value)}
                  className={cn(
                    "flex items-center gap-2 p-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer text-left min-w-0",
                    isActive
                      ? opt.activeCls
                      : "border-border/60 bg-background text-muted-foreground hover:text-foreground hover:bg-muted/40"
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Note */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
            3. Admin Note (Optional)
          </label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Field visit, biometric sync fix..."
            className="h-9 text-xs rounded-lg"
          />
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] border-t border-border/60 bg-background/95 backdrop-blur-xs grid grid-cols-2 gap-3 shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
          className="h-11 rounded-lg text-xs font-semibold cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || selectedDates.length === 0}
          className="h-11 rounded-lg text-xs font-bold cursor-pointer gap-1.5 shadow-sm"
        >
          {isSubmitting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <CalendarCheck2 className="size-3.5" />
          )}
          <span>
            Update {selectedDates.length} {selectedDates.length === 1 ? "Day" : "Days"}
          </span>
        </Button>
      </div>
    </form>
  );
}

export function BulkAttendanceModal({
  isOpen,
  onClose,
  employee,
  employeeId,
  year,
  month,
  dailyBreakdown = [],
  onSuccess,
}) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full h-[100dvh] max-w-none sm:max-w-lg p-0 gap-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        {isOpen && (
          <BulkAttendanceSheetBody
            key={`${employeeId}-${year}-${month}`}
            employee={employee}
            employeeId={employeeId}
            year={year}
            month={month}
            dailyBreakdown={dailyBreakdown}
            onClose={onClose}
            onSuccess={onSuccess}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

export default BulkAttendanceModal;
