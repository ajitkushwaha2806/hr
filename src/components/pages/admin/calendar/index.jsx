"use client";
import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Briefcase, Sparkles, Coffee, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useCalendar } from "@/store/hooks/useCalendar";
import { AttendanceService } from "@/services/frontend/attendance";
import useNotification from "@/store/hooks/useNotification";
import { AttendanceCalendar } from "@/components/pages/employee/dashboard/fragments/attendance-calendar";
import { DayEditModal } from "./fragments/day-edit-modal";
import { cn } from "@/lib/utils";

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, colorClass, isLoading }) {
  if (isLoading) {
    return (
      <div className="rounded-md border border-border/50 p-3 flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="h-6 w-10 rounded" />
        </div>
        <Skeleton className="size-7 rounded-md" />
      </div>
    );
  }
  return (
    <div className={cn("rounded-md border p-3 flex items-start justify-between gap-2", colorClass)}>
      <div>
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="text-xl font-bold text-foreground mt-0.5">{value ?? "—"}</p>
      </div>
      <div className="size-7 rounded-md bg-background/60 border border-border/50 flex items-center justify-center shrink-0">
        <Icon className="size-3.5 text-muted-foreground" />
      </div>
    </div>
  );
}

export default function AdminCalendarManagement() {
  const queryClient = useQueryClient();
  const notification = useNotification();

  const {
    year,
    month,
    nextMonth,
    prevMonth,
    jumpToToday,
    days = [],
    todayString,
    isLoading,
    isFetching,
    refetch,
    updateDay,
    isUpdating,
    clearDay,
    isClearing,
  } = useCalendar();

  const { data: officeLocation } = useQuery({
    queryKey: ["office-location"],
    queryFn: () => AttendanceService.getOfficeLocation(),
    select: (res) => res?.data || res || {},
    staleTime: 1000 * 60 * 5,
  });

  const weeklyOffDays = Array.isArray(officeLocation?.weeklyOffDays)
    ? officeLocation.weeklyOffDays
    : ["Saturday", "Sunday"];

  const weeklyOffMutation = useMutation({
    mutationFn: (updatedDays) => AttendanceService.updateWeeklyOffDays(updatedDays),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["office-location"] });
      queryClient.invalidateQueries({ queryKey: ["organization-calendar"] });
      notification.success("Company weekly off days updated");
    },
    onError: (err) => {
      notification.error(err?.response?.data?.message || "Failed to update weekly off days");
    },
  });

  const handleToggleWeeklyOff = (day) => {
    if (weeklyOffMutation.isPending) return;
    const updated = weeklyOffDays.includes(day)
      ? weeklyOffDays.filter((d) => d !== day)
      : [...weeklyOffDays, day];
    weeklyOffMutation.mutate(updated);
  };

  const [selectedDay, setSelectedDay] = useState(null);

  const handleSelectDay = (dayItem) => {
    setSelectedDay(dayItem);
  };

  const handleCloseModal = () => {
    setSelectedDay(null);
  };

  const handleSaveDay = async ({ dateString, type, title, description }) => {
    try {
      await updateDay({ dateString, type, title, description });
      setSelectedDay(null);
    } catch {
      // Error handled by useCalendar mutation
    }
  };

  const handleResetDay = async (dateString) => {
    try {
      await clearDay(dateString);
      setSelectedDay(null);
    } catch {
      // Error handled by useCalendar mutation
    }
  };

  // Compute stats from days array
  const calendarStats = useMemo(() => {
    const totalDays = days.length;
    const workingDays = days.filter((d) => d.type === "WORKING_DAY").length;
    const holidays = days.filter(
      (d) => d.type === "HOLIDAY" || d.attendanceStatus === "HOLIDAY"
    ).length;
    const weeklyOffs = days.filter(
      (d) => d.type === "WEEKLY_OFF" || d.attendanceStatus === "WEEKLY_OFF"
    ).length;
    return { totalDays, workingDays, holidays, weeklyOffs };
  }, [days]);

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 sm:size-10 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <CalendarDays className="size-4.5 sm:size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                Company Calendar
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                Tap any day to configure holiday, off, or working day
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={refetch}
            disabled={isLoading || isFetching}
            className="h-8 w-8 p-0 rounded-md border-border/60 cursor-pointer shrink-0"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          </Button>
        </div>

        {/* ── Stat Cards ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <StatCard
            label="Total Days"
            value={calendarStats.totalDays}
            icon={CalendarDays}
            colorClass="border-slate-500/20 bg-slate-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Working Days"
            value={calendarStats.workingDays}
            icon={Briefcase}
            colorClass="border-emerald-500/20 bg-emerald-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Holidays"
            value={calendarStats.holidays}
            icon={Sparkles}
            colorClass="border-purple-500/20 bg-purple-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Weekly Offs"
            value={calendarStats.weeklyOffs}
            icon={Coffee}
            colorClass="border-amber-500/20 bg-amber-500/5"
            isLoading={isLoading}
          />
        </div>

        {/* ── Calendar ─────────────────────────────────────────────────────── */}
        <AttendanceCalendar
          mode="admin"
          year={year}
          month={month}
          days={days}
          todayString={todayString}
          onNextMonth={nextMonth}
          onPrevMonth={prevMonth}
          onJumpToday={jumpToToday}
          onRefresh={refetch}
          onSelectDay={handleSelectDay}
          weeklyOffDays={weeklyOffDays}
          onToggleWeeklyOff={handleToggleWeeklyOff}
          isSavingWeeklyOff={weeklyOffMutation.isPending}
          isLoading={isLoading}
          isFetching={isFetching}
        />
      </div>

      {/* Day Edit Modal */}
      {selectedDay && (
        <DayEditModal
          key={selectedDay.dateString}
          day={selectedDay}
          onClose={handleCloseModal}
          onSave={handleSaveDay}
          onReset={handleResetDay}
          isUpdating={isUpdating}
          isClearing={isClearing}
        />
      )}
    </div>
  );
}
