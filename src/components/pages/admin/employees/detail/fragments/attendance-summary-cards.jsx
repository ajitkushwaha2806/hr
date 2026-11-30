"use client";
import React from "react";
import {
  CalendarDays,
  UserCheck,
  CalendarCheck2,
  TrendingDown,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function AttendanceSummaryCards({ stats = {}, isLoading = false }) {
  const {
    totalWorkingDays = 0,
    effectivePresentDays = 0,
    fullDaysPresent = 0,
    halfDaysPresent = 0,
    casualLeaves = {},
    approvedLopLeaves = {},
    absent = 0,
    unapprovedAbsentDays = 0,
  } = stats || {};

  const casualDays = Number(casualLeaves?.totalDays || 0);
  const lopDays = Number(approvedLopLeaves?.totalDays || 0);
  const effectiveAbsences = unapprovedAbsentDays || absent;
  const totalPayLossDays =
    stats?.totalPayLossDays !== undefined
      ? stats.totalPayLossDays
      : lopDays + effectiveAbsences * 2;

  const cards = [
    {
      title: "Working Days",
      value: `${totalWorkingDays}d`,
      subtitle: "Monthly required days",
      icon: CalendarDays,
      cardCls: "border-border/60 bg-slate-50/80 dark:bg-zinc-800/40",
      valueCls: "text-foreground",
      iconCls: "text-muted-foreground/70",
    },
    {
      title: "Present Days",
      value: `${effectivePresentDays}d`,
      subtitle: `${fullDaysPresent} full · ${halfDaysPresent} half days`,
      icon: UserCheck,
      cardCls: "border-emerald-500/20 bg-emerald-500/5",
      valueCls: "text-emerald-600 dark:text-emerald-400",
      iconCls: "text-emerald-500",
    },
    {
      title: "Paid Leaves",
      value: `${casualDays}d`,
      subtitle: "Approved casual leaves",
      icon: CalendarCheck2,
      cardCls: "border-blue-500/20 bg-blue-500/5",
      valueCls: "text-blue-600 dark:text-blue-400",
      iconCls: "text-blue-500",
    },
    {
      title: "Pay Loss Deductions",
      value: `${totalPayLossDays}d`,
      subtitle:
        totalPayLossDays > 0
          ? `${effectiveAbsences * 2}d absence + ${lopDays}d LOP`
          : "Zero deductions",
      icon: TrendingDown,
      cardCls: "border-rose-500/20 bg-rose-500/5",
      valueCls: "text-rose-600 dark:text-rose-400",
      iconCls: "text-rose-500",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="rounded-md border border-border/50 bg-slate-50/60 dark:bg-zinc-800/30 p-3 flex flex-col justify-between gap-2"
          >
            <div className="flex justify-between items-center gap-1.5">
              <Skeleton className="h-3 w-20 rounded" />
              <Skeleton className="size-4 rounded shrink-0" />
            </div>
            <Skeleton className="h-6 w-14 rounded-md" />
            <Skeleton className="h-2.5 w-24 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <div
            key={i}
            className={`rounded-md border p-3 flex flex-col justify-between transition-all ${c.cardCls} min-w-0`}
          >
            <div className="flex items-start justify-between gap-1.5 min-w-0">
              <span
                className="text-[11px] font-medium text-muted-foreground truncate"
                title={c.title}
              >
                {c.title}
              </span>
              <Icon className={`size-4 shrink-0 ${c.iconCls}`} />
            </div>

            <div className="min-w-0 mt-1">
              <div className={`text-lg sm:text-xl font-extrabold tracking-tight tabular-nums truncate ${c.valueCls}`}>
                {c.value}
              </div>
              <p
                className="text-[10.5px] text-muted-foreground truncate mt-0.5"
                title={c.subtitle}
              >
                {c.subtitle}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
