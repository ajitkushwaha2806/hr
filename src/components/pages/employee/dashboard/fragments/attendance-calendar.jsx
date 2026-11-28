"use client";
import { Button } from "@/components/ui/button";
import { CalendarLegend } from "./calendar-legend";
import { Skeleton } from "@/components/ui/skeleton";
import { getTodayDateString } from "@/lib/utils";
import { CALENDAR_LEGENDS } from "../helpers/constants";
import { MONTH_NAMES, WEEKDAYS, resolveDayCategory, getDayCellStyles, getStatusBadge } from "./calendar-helpers";
import { ChevronLeft, ChevronRight, Calendar, Sparkles, Coffee, CheckCircle2, CalendarDays, XCircle, Clock, RefreshCw, Edit3, Check } from "lucide-react";

const FULL_WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const ADMIN_CALENDAR_LEGENDS = [
  {
    id: "working_day",
    label: "Working Day",
    icon: CheckCircle2,
    iconClass: "text-emerald-600 dark:text-emerald-400",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  {
    id: "holiday",
    label: "Official Holiday",
    icon: Sparkles,
    iconClass: "text-purple-600 dark:text-purple-400",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300",
  },
  {
    id: "weekly_off",
    label: "Weekly Off",
    icon: Coffee,
    iconClass: "text-slate-500 dark:text-slate-400",
    badgeClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300",
  },
  {
    id: "modified",
    label: "Admin Modified",
    dotColor: "bg-amber-500",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
];

export function AttendanceCalendar({
  year = 2026,
  month = 10,
  days = [],
  todayString,
  onNextMonth,
  onPrevMonth,
  onJumpToday,
  onRefresh,
  onSelectDay,
  weeklyOffDays,
  onToggleWeeklyOff,
  isSavingWeeklyOff = false,
  mode = "employee",
  isLoading = false,
  isFetching = false,
  legends,
}) {
  const isAdmin = mode === "admin";
  const activeLegends = legends || (isAdmin ? ADMIN_CALENDAR_LEGENDS : CALENDAR_LEGENDS);
  const currentTodayString = todayString || getTodayDateString("Asia/Kolkata");
  const monthName = MONTH_NAMES[month - 1] || "Month";

  const firstDayOfMonth = new Date(year, month - 1, 1);
  const sundayBasedDay = firstDayOfMonth.getDay();
  const mondayBasedOffset = (sundayBasedDay + 6) % 7;
  const totalCells = mondayBasedOffset + days.length;
  const trailingBlanks = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);

  const isCurrentMonthView = () => {
    const now = new Date();
    return year === now.getFullYear() && month === (now.getMonth() + 1);
  };

  const presentCount = days.filter((d) => d.attendanceStatus === "PRESENT").length;
  const checkedInCount = days.filter((d) => d.attendanceStatus === "CHECKED_IN").length;
  const halfDaysCount = days.filter((d) => d.attendanceStatus === "HALF_DAY").length;
  const absentCount = days.filter(
    (d) => d.attendanceStatus === "ABSENT" || d.attendanceStatus === "DOUBLE_PAY_LOSS"
  ).length;
  const workingDaysCount = days.filter((d) => d.type === "WORKING_DAY").length;
  const holidaysCount = days.filter((d) => d.type === "HOLIDAY" || d.attendanceStatus === "HOLIDAY").length;
  const weeklyOffCount = days.filter((d) => d.type === "WEEKLY_OFF" || d.attendanceStatus === "WEEKLY_OFF").length;
  const leavesCount = days.filter(
    (d) => d.attendanceStatus === "CASUAL_LEAVE" || d.attendanceStatus === "LOSS_OF_PAY"
  ).length;
  const customCount = days.filter((d) => d.isCustom).length;

  return (
    <div className="rounded-md border border-border/80 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden transition-all">
      <div className="p-3.5 sm:p-5 border-b border-border/50 bg-slate-50/50 dark:bg-zinc-900/80">
        <div className="flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="size-9 sm:size-10 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 shadow-2xs">
              <Calendar className="size-4.5 sm:size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="text-base sm:text-xl font-bold tracking-tight text-foreground truncate">
                  {monthName} {year}
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                {isAdmin
                  ? "Tap any day to configure holiday, off, or working day"
                  : "Monthly Work Days & Attendance"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isCurrentMonthView() && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onJumpToday}
                className="h-8 px-2.5 rounded-md text-xs font-semibold border-border/70 hover:bg-muted active:scale-95 cursor-pointer shadow-2xs"
              >
                Today
              </Button>
            )}

            <div className="inline-flex items-center rounded-md border border-border/70 bg-background p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={onPrevMonth}
                disabled={!isAdmin && year <= 2026 && month <= 10}
                className="size-7 sm:size-8 rounded-md flex items-center justify-center text-foreground hover:bg-muted active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                title="Previous Month"
                aria-label="Previous Month"
              >
                <ChevronLeft className="size-4" />
              </button>
              <div className="w-px h-3.5 bg-border/60 mx-0.5" />
              <button
                type="button"
                onClick={onNextMonth}
                disabled={!isAdmin && year >= 2027 && month >= 12}
                className="size-7 sm:size-8 rounded-md flex items-center justify-center text-foreground hover:bg-muted active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                title="Next Month"
                aria-label="Next Month"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            {onRefresh && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onRefresh}
                disabled={isFetching}
                className="size-8 sm:size-9 rounded-md border-border/70 hover:bg-muted active:scale-95 cursor-pointer shadow-2xs shrink-0"
                title="Refresh Calendar"
                aria-label="Refresh Calendar"
              >
                <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
              </Button>
            )}
          </div>
        </div>

        {isLoading && days.length === 0 ? (
          <div className="flex items-center gap-2 pt-3">
            <Skeleton className="h-6 w-20 rounded-sm" />
            <Skeleton className="h-6 w-24 rounded-sm" />
            <Skeleton className="h-6 w-24 rounded-sm" />
          </div>
        ) : isAdmin ? (
          <div className="flex items-center gap-1.5 sm:gap-2 pt-3 overflow-x-auto no-scrollbar pb-0.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-muted/70 text-foreground shrink-0 whitespace-nowrap">
              <CalendarDays className="size-3 shrink-0 text-muted-foreground" />
              <span>{days.length} Days</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0 whitespace-nowrap">
              <CheckCircle2 className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{workingDaysCount} Working</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-purple-500/10 text-purple-700 dark:text-purple-300 shrink-0 whitespace-nowrap">
              <Sparkles className="size-3 shrink-0 text-purple-600 dark:text-purple-400" />
              <span>{holidaysCount} {holidaysCount === 1 ? "Holiday" : "Holidays"}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-slate-500/10 text-slate-700 dark:text-slate-300 shrink-0 whitespace-nowrap">
              <Coffee className="size-3 shrink-0 text-slate-500 dark:text-slate-400" />
              <span>{weeklyOffCount} {weeklyOffCount === 1 ? "Weekly Off" : "Weekly Offs"}</span>
            </span>

            {customCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 shrink-0 whitespace-nowrap">
                <span className="size-2 rounded-full bg-amber-500 shrink-0" />
                <span>{customCount} Modified</span>
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2 pt-3 overflow-x-auto no-scrollbar pb-0.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0 whitespace-nowrap">
              <CheckCircle2 className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{presentCount} Present</span>
            </span>

            {checkedInCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0 whitespace-nowrap">
                <span className="relative flex size-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
                </span>
                <span>{checkedInCount} Working Now</span>
              </span>
            )}

            {halfDaysCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 shrink-0 whitespace-nowrap">
                <Clock className="size-3 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{halfDaysCount} Half Day{halfDaysCount > 1 ? "s" : ""}</span>
              </span>
            )}

            {absentCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300 shrink-0 whitespace-nowrap">
                <XCircle className="size-3 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{absentCount} Absent</span>
              </span>
            )}

            {holidaysCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-purple-500/10 text-purple-700 dark:text-purple-300 shrink-0 whitespace-nowrap">
                <Sparkles className="size-3 shrink-0 text-purple-600 dark:text-purple-400" />
                <span>{holidaysCount} Holiday{holidaysCount > 1 ? "s" : ""}</span>
              </span>
            )}

            {weeklyOffCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-slate-500/10 text-slate-700 dark:text-slate-300 shrink-0 whitespace-nowrap">
                <Coffee className="size-3 shrink-0 text-slate-500 dark:text-slate-400" />
                <span>{weeklyOffCount} {weeklyOffCount === 1 ? "Weekly Off" : "Weekly Offs"}</span>
              </span>
            )}

            {leavesCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-sky-500/10 text-sky-700 dark:text-sky-300 shrink-0 whitespace-nowrap">
                <CalendarDays className="size-3 shrink-0 text-sky-600 dark:text-sky-400" />
                <span>{leavesCount} Leave{leavesCount > 1 ? "s" : ""}</span>
              </span>
            )}
          </div>
        )}

        {isAdmin && typeof onToggleWeeklyOff === "function" && (
          <div className="mt-3 pt-3 border-t border-border/40 flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0">
              Weekly Offs:
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {FULL_WEEK_DAYS.map((day) => {
                const isOff = Array.isArray(weeklyOffDays) && weeklyOffDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isSavingWeeklyOff}
                    onClick={() => onToggleWeeklyOff(day)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-all shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                      isOff
                        ? "bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 font-bold shadow-2xs"
                        : "bg-background border border-border/60 text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {isOff && <Check className="size-3 text-amber-600 dark:text-amber-400 shrink-0" />}
                    <span>{day}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="hidden sm:grid grid-cols-7 border-b border-border/40 bg-muted/20 text-center">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className={`relative min-h-[420px] sm:min-h-[500px] transition-opacity duration-200 ${isFetching ? "opacity-75" : "opacity-100"}`}>
        {(isLoading || isFetching) && days.length > 0 && (
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-primary/30 overflow-hidden z-20">
            <div className="h-full bg-primary animate-pulse w-full" />
          </div>
        )}

        {isLoading && days.length === 0 ? (
          <div className="grid grid-cols-4 sm:grid-cols-7 auto-rows-fr divide-x divide-y divide-border/30 border-b border-border/30">
            {Array.from({ length: 35 }).map((_, i) => (
              <div
                key={`calendar-cell-skeleton-${i}`}
                className="min-h-[85px] sm:min-h-[105px] p-2 sm:p-2.5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="size-6 sm:size-7 rounded-full" />
                    <Skeleton className="sm:hidden h-2.5 w-6 rounded" />
                  </div>
                </div>
                <div className="mt-auto pt-2 space-y-1">
                  {i % 4 === 1 && <Skeleton className="h-4.5 w-16 rounded-sm" />}
                  {i % 7 === 5 && <Skeleton className="h-4.5 w-20 rounded-sm" />}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-7 auto-rows-fr divide-x divide-y divide-border/30 border-b border-border/30">
            {Array.from({ length: mondayBasedOffset }).map((_, i) => (
              <div
                key={`blank-${i}`}
                className="hidden sm:block min-h-[80px] sm:min-h-[105px] p-2 bg-slate-50/20 dark:bg-zinc-950/20 opacity-30 select-none"
              />
            ))}

          {days.map((dayItem) => {
            const displayDay = isAdmin ? { ...dayItem, attendanceStatus: undefined } : dayItem;
            const category = resolveDayCategory(displayDay, currentTodayString);
            const { cellClass, numberClass } = getDayCellStyles(category);
            const isInteractive = typeof onSelectDay === "function";

            return (
              <div
                key={dayItem.dateString}
                onClick={isInteractive ? () => onSelectDay(dayItem) : undefined}
                role={isInteractive ? "button" : undefined}
                tabIndex={isInteractive ? 0 : undefined}
                onKeyDown={
                  isInteractive
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectDay(dayItem);
                        }
                      }
                    : undefined
                }
                className={`min-h-[85px] sm:min-h-[105px] p-2 sm:p-2.5 transition-all flex flex-col justify-between group relative select-none ${cellClass} ${
                  isInteractive ? "cursor-pointer hover:bg-muted/30 active:bg-muted/50" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <span
                      className={`size-6 sm:size-7 rounded-full flex items-center justify-center text-xs sm:text-sm transition-transform group-hover:scale-110 shrink-0 ${numberClass}`}
                    >
                      {dayItem.day}
                    </span>
                    <span className="sm:hidden text-[10px] font-bold text-muted-foreground/80 uppercase tracking-tight">
                      {dayItem.dayOfWeek}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {(dayItem.isCustom || dayItem.isManualOverride) && (
                      <span
                        className="size-1.5 rounded-full bg-amber-500"
                        title={dayItem.isManualOverride ? `Manual override: ${dayItem.manualOverride?.status || "Set by Admin"}` : "Custom day by admin"}
                      />
                    )}
                    {isInteractive && (
                      <Edit3 className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                </div>

                <div className="space-y-1 mt-1">
                  {getStatusBadge(displayDay, undefined, { showWorkingDay: isAdmin })}
                </div>
              </div>
            );
          })}

            {Array.from({ length: trailingBlanks }).map((_, i) => (
              <div
                key={`trailing-blank-${i}`}
                className="hidden sm:block min-h-[80px] sm:min-h-[105px] p-2 bg-slate-50/20 dark:bg-zinc-950/20 opacity-30 select-none"
              />
            ))}
        </div>
      )}
      </div>

      <CalendarLegend legends={activeLegends} />
    </div>
  );
}

export default AttendanceCalendar;