"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCalendar } from "@/store/hooks/useCalendar";
import { AttendanceService } from "@/services/frontend/attendance";
import useNotification from "@/store/hooks/useNotification";
import { AttendanceCalendar } from "@/components/pages/employee/dashboard/fragments/attendance-calendar";
import { DayEditModal } from "./fragments/day-edit-modal";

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

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-3 sm:pb-6">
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
