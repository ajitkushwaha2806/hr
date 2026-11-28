"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const HOURS_12 = ["12", "01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"];
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

function parse24h(value) {
  const [rawH = "09", rawM = "00"] = (value || "09:00").split(":");
  const h24 = Math.max(0, Math.min(23, Number(rawH) || 0));
  const m = String(Math.max(0, Math.min(59, Number(rawM) || 0))).padStart(2, "0");
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return {
    hour12: String(h12).padStart(2, "0"),
    minute: m,
    period,
  };
}

function to24h(hour12Str, minuteStr, period) {
  let h = Number(hour12Str) || 12;
  if (period === "AM") {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  return `${String(h).padStart(2, "0")}:${minuteStr}`;
}

export function TimePicker({ value = "09:00", onChange, className }) {
  const [open, setOpen] = useState(false);
  const { hour12, minute, period } = parse24h(value);

  const minuteOptions = MINUTES.includes(minute)
    ? MINUTES
    : [...MINUTES, minute].sort();

  const update = (nextH, nextM, nextP) => {
    onChange?.(to24h(nextH, nextM, nextP));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "w-full h-10.5 px-3 rounded-md border border-border bg-background flex items-center justify-between gap-2 text-sm sm:text-xs font-mono font-medium text-foreground hover:border-primary/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer",
              className
            )}
          />
        }
      >
        <span>
          {hour12}:{minute} {period}
        </span>
        <Clock className="size-3.5 text-muted-foreground shrink-0" />
      </PopoverTrigger>

      <PopoverContent align="start" sideOffset={6} className="w-[228px] p-2.5">
        <div className="grid grid-cols-3 gap-1.5">
          {/* Hour Column */}
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground text-center pb-1">
              Hr
            </p>
            <div className="h-44 overflow-y-auto space-y-0.5 pr-0.5">
              {HOURS_12.map((h) => {
                const active = h === hour12;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => update(h, minute, period)}
                    className={cn(
                      "w-full py-1.5 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    {h}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Minute Column */}
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground text-center pb-1">
              Min
            </p>
            <div className="h-44 overflow-y-auto space-y-0.5 pr-0.5">
              {minuteOptions.map((m) => {
                const active = m === minute;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => update(hour12, m, period)}
                    className={cn(
                      "w-full py-1.5 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          {/* AM/PM Column */}
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground text-center pb-1">
              Period
            </p>
            <div className="space-y-1">
              {["AM", "PM"].map((p) => {
                const active = p === period;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => update(hour12, minute, p)}
                    className={cn(
                      "w-full py-2 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer",
                      active
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-2 pt-2 border-t border-border/60 flex items-center justify-between">
          <span className="text-[11px] font-mono font-semibold text-muted-foreground">
            {hour12}:{minute} {period}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-2.5 py-1 rounded-md bg-primary text-primary-foreground text-[11px] font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
