"use client";
import React, { useState } from "react";
import { format } from "date-fns";
import {
  X,
  Briefcase,
  Coffee,
  Sparkles,
  RotateCcw,
  Check,
  Loader2,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const DAY_TYPES = [
  {
    type: "WORKING_DAY",
    label: "Working Day",
    icon: Briefcase,
    activeClass: "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-600/20",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  },
  {
    type: "WEEKLY_OFF",
    label: "Weekly Off",
    icon: Coffee,
    activeClass: "border-amber-600 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-2 ring-amber-600/20",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
  {
    type: "HOLIDAY",
    label: "Holiday",
    icon: Sparkles,
    activeClass: "border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200 ring-2 ring-sky-600/20",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800",
  },
];

export function DayEditModal({
  day,
  onClose,
  onSave,
  onReset,
  isUpdating = false,
  isClearing = false,
}) {
  const [selectedType, setSelectedType] = useState(() => day?.type || "WORKING_DAY");
  const [title, setTitle] = useState(
    () => day?.title || (day?.type === "HOLIDAY" ? "Holiday" : day?.type === "WEEKLY_OFF" ? "Weekly Off" : "Working Day")
  );
  const [description, setDescription] = useState(() => day?.description || "");

  if (!day) return null;

  // Format date display e.g. "Saturday, November 07, 2026"
  let formattedDate = day.dateString;
  try {
    const [y, m, d] = day.dateString.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    formattedDate = format(dateObj, "EEEE, MMMM dd, yyyy");
  } catch {
    formattedDate = day.dateString;
  }

  const handleTypeSelect = (type) => {
    setSelectedType(type);
    if (!title || title === "Working Day" || title === "Weekly Off" || title === "Holiday") {
      if (type === "HOLIDAY") setTitle("Holiday");
      else if (type === "WEEKLY_OFF") setTitle("Weekly Off");
      else setTitle("Working Day");
    }
  };

  const handleSave = () => {
    onSave({
      dateString: day.dateString,
      type: selectedType,
      title: title.trim() || undefined,
      description: description.trim() || undefined,
    });
  };

  const handleReset = () => {
    onReset(day.dateString);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in-0 duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isUpdating && !isClearing) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-md bg-card rounded-md border border-border shadow-2xl p-4 sm:p-5 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <CalendarDays className="size-4" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
              {formattedDate}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUpdating || isClearing}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Day Type Selector */}
        <div className="grid grid-cols-3 gap-2">
          {DAY_TYPES.map((dt) => {
            const isSelected = selectedType === dt.type;
            const IconComp = dt.icon;
            return (
              <button
                key={dt.type}
                type="button"
                onClick={() => handleTypeSelect(dt.type)}
                className={`relative p-2.5 rounded-md border transition-all flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer ${
                  isSelected
                    ? dt.activeClass
                    : "border-border/70 hover:border-border hover:bg-muted/30 bg-background"
                }`}
              >
                {isSelected && (
                  <span className="absolute top-1.5 right-1.5 size-3.5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                    <Check className="size-2 stroke-[3]" />
                  </span>
                )}
                <div
                  className={`size-8 rounded-md flex items-center justify-center border ${dt.badgeClass}`}
                >
                  <IconComp className="size-4" />
                </div>
                <span className="text-[11px] font-bold leading-tight">{dt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Title Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              selectedType === "HOLIDAY"
                ? "e.g. Diwali, Independence Day"
                : selectedType === "WEEKLY_OFF"
                ? "e.g. Weekly Off"
                : "e.g. Working Day"
            }
            className="w-full h-10 px-3 text-xs rounded-md bg-background border border-border/80 text-foreground placeholder:text-muted-foreground/60 focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Description / Note */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground block">
            Note <span className="font-normal text-muted-foreground">(Optional)</span>
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional note..."
            className="w-full p-2.5 text-xs rounded-md bg-background border border-border/80 text-foreground placeholder:text-muted-foreground/60 focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
          />
        </div>

        {/* Modal Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2 pt-2 border-t border-border/60">
          <div>
            {day.isCustom && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={isUpdating || isClearing}
                className="w-full sm:w-auto h-8.5 rounded-md text-xs font-semibold text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                {isClearing ? (
                  <>
                    <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                    Resetting...
                  </>
                ) : (
                  <>
                    <RotateCcw className="size-3.5 mr-1.5" />
                    Reset to Default
                  </>
                )}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isUpdating || isClearing}
              className="flex-1 sm:flex-none h-8.5 rounded-md text-xs font-semibold cursor-pointer border-border/80"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isUpdating || isClearing}
              className="flex-1 sm:flex-none h-8.5 rounded-md text-xs font-bold cursor-pointer bg-primary text-primary-foreground shadow-2xs active:scale-95 transition-all"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="size-3.5 mr-1.5" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
