import React from "react";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  CalendarOff,
  PauseCircle,
  XCircle,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const EMPLOYEE_STATUS_OPTIONS = [
  "Active",
  "On Leave",
  "Probation",
  "Inactive",
  "Terminated",
];

const STATUS_VARIANTS = {
  Active: {
    bg: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800",
    icon: CheckCircle2,
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  Probation: {
    bg: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-800",
    icon: Clock,
    iconColor: "text-purple-600 dark:text-purple-400",
  },
  "On Leave": {
    bg: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800",
    icon: CalendarOff,
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  Inactive: {
    bg: "bg-gray-100 text-gray-700 border-gray-200 dark:bg-zinc-800 dark:text-gray-300 dark:border-zinc-700",
    icon: PauseCircle,
    iconColor: "text-gray-500 dark:text-gray-400",
  },
  Terminated: {
    bg: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800",
    icon: XCircle,
    iconColor: "text-red-600 dark:text-red-400",
  },
};

export const EmployeeStatusBadge = ({ status = "Active" }) => {
  const config = STATUS_VARIANTS[status] || STATUS_VARIANTS.Active;
  const StatusIcon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border",
        config.bg
      )}
    >
      <StatusIcon className={cn("size-3.5 shrink-0", config.iconColor)} />
      {status}
    </span>
  );
};

export const EmployeeStatusSelect = ({
  status = "Active",
  onChange,
  disabled = false,
  compact = false,
}) => {
  const current = EMPLOYEE_STATUS_OPTIONS.includes(status) ? status : "Active";
  const config = STATUS_VARIANTS[current] || STATUS_VARIANTS.Active;
  const StatusIcon = config.icon;

  if (!onChange) {
    return <EmployeeStatusBadge status={current} />;
  }

  return (
    <div
      className="inline-block"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <Select value={current} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          className={cn(
            "w-auto gap-1.5 rounded-md font-semibold border shadow-none focus:ring-1 focus:ring-primary cursor-pointer",
            compact ? "h-6.5 px-2 text-[10px]" : "h-7.5 px-2.5 text-xs",
            config.bg
          )}
        >
          <StatusIcon
            className={cn(
              "shrink-0",
              compact ? "size-3" : "size-3.5",
              config.iconColor
            )}
          />
          <SelectValue>{current}</SelectValue>
        </SelectTrigger>
        <SelectContent align="end" className="min-w-[145px]">
          {EMPLOYEE_STATUS_OPTIONS.map((opt) => {
            const optConfig = STATUS_VARIANTS[opt] || STATUS_VARIANTS.Active;
            const OptIcon = optConfig.icon;
            return (
              <SelectItem key={opt} value={opt} className="text-xs cursor-pointer">
                <span className="inline-flex items-center gap-2 font-medium">
                  <OptIcon className={cn("size-3.5 shrink-0", optConfig.iconColor)} />
                  <span>{opt}</span>
                </span>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
};

export const DepartmentBadge = ({ department = "General" }) => {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-muted/60 text-foreground border border-border/60 max-w-full">
      <span className="truncate">{department}</span>
    </span>
  );
};

export const EmploymentTypeBadge = ({ type = "Full-Time" }) => {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium text-muted-foreground bg-secondary/50">
      {type}
    </span>
  );
};

export const TeamLeadBadge = () => {
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 border border-violet-200 dark:border-violet-800 shrink-0">
      <span className="size-1.5 rounded-full bg-violet-500" />
      TL
    </span>
  );
};
