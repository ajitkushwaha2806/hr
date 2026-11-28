"use client";
import React from "react";
import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No results found",
  description,
  action,
  size = "default",
  bordered = false,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        bordered && "border rounded-md border-dashed border-border/70 bg-muted/20",
        size === "sm" && "py-6 px-4",
        size === "default" && "py-8 px-4 sm:py-10 sm:px-6",
        size === "lg" && "py-12 px-6",
        className
      )}
    >
      <div className="flex size-11 items-center justify-center rounded-md bg-primary/8 border border-primary/15 text-primary/80 mb-3 shadow-2xs">
        {React.isValidElement(Icon) ? (
          React.cloneElement(Icon, {
            className: cn("size-5 text-primary/80", Icon.props.className)
          })
        ) : (
          <Icon className="size-5 text-primary/80" />
        )}
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">{title}</h3>
      {description && (
        <p className="text-xs text-muted-foreground mt-1 max-w-xs sm:max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}