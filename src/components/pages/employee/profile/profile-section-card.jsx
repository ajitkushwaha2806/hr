"use client";

export default function ProfileSectionCard({
  title,
  icon: Icon,
  tag,
  children,
}) {
  return (
    <div className="rounded-none sm:rounded-md border-y sm:border border-border/50 bg-white dark:bg-zinc-900 p-3.5 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/50">
        <h2 className="text-xs sm:text-sm font-bold text-foreground tracking-tight flex items-center gap-2 min-w-0">
          {Icon && (
            <span className="size-6.5 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Icon className="size-3.5" />
            </span>
          )}
          <span className="truncate">{title}</span>
        </h2>
        {tag && (
          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0">
            {tag}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
