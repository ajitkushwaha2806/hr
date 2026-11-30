"use client";

import Link from "next/link";
import { useAuthUser } from "@/provider/auth";
import { Skeleton } from "@/components/ui/skeleton";
import Asset from "@/components/common/Asset";
import { useCalendar } from "@/store/hooks/useCalendar";
import { useAttendance } from "@/store/hooks/useAttendance";
import AttendanceCalendar from "./fragments/attendance-calendar";
import AttendancePunchBar from "./fragments/attendance-punch-bar";
import TutorialSection from "@/components/global/tutorial-section";
import { FileEdit } from "lucide-react";

export default function EmployeeDashboard() {
  const { user } = useAuthUser();
  const {
    year,
    month,
    days = [],
    todayString,
    isLoading: isCalendarLoading,
    isFetching: isCalendarFetching,
    nextMonth,
    prevMonth,
    jumpToToday,
  } = useCalendar();
  const { todayStatus, refreshAttendance, isLoading: isAttendanceLoading } =
    useAttendance();

  const employee = todayStatus?.employee;
  const displayName =
    employee?.name || user?.firstName || user?.name || "Employee";

  const getGreetingData = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: "Good morning", emoji: "☀️" };
    if (hour < 17) return { text: "Good afternoon", emoji: "👋" };
    if (hour < 21) return { text: "Good evening", emoji: "🌆" };
    return { text: "Good night", emoji: "🌙" };
  };

  const { text: greetingText, emoji: greetingEmoji } = getGreetingData();
  const isProfileLoading = isAttendanceLoading && !todayStatus;

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4 space-y-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">
        {/* Header matching Salary Advance */}
        <div className="flex items-center justify-between gap-3">
          {isProfileLoading ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <Skeleton className="size-10 rounded-md shrink-0" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-24 rounded" />
                <Skeleton className="h-5 w-36 rounded-md" />
              </div>
            </div>
          ) : (
            <Link
              href="/employee/profile"
              className="flex items-center gap-2.5 min-w-0 group"
              title="View Employee Profile"
            >
              <div className="relative shrink-0">
                <Asset
                  src={employee?.avatar || user?.imageUrl}
                  name={displayName}
                  className="size-10 rounded-md border border-border/70 group-hover:border-primary/60 shadow-2xs transition-colors"
                />
                {todayStatus?.hasCheckedIn && (
                  <span
                    className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 border-2 border-background"
                    title="Checked in today"
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <span>{greetingText}</span>
                  <span className="select-none">{greetingEmoji}</span>
                </div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground truncate group-hover:text-primary transition-colors">
                  {displayName}
                </h1>
              </div>
            </Link>
          )}

          <Link
            href="/employee/attendance-corrections"
            className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-md bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 text-xs font-semibold shrink-0 transition-colors"
          >
            <FileEdit className="size-3.5" />
            <span>Correction</span>
          </Link>
        </div>

        <AttendancePunchBar
          todayStatus={todayStatus}
          onRefresh={refreshAttendance}
          isLoading={isAttendanceLoading}
        />

        <AttendanceCalendar
          year={year}
          month={month}
          days={days}
          todayString={todayString}
          onNextMonth={nextMonth}
          onPrevMonth={prevMonth}
          onJumpToday={jumpToToday}
          isLoading={isCalendarLoading}
          isFetching={isCalendarFetching}
        />
      </div>

      {/* Scalable Video Tutorials Section */}
      <TutorialSection role="employee" />
    </div>
  );
}
