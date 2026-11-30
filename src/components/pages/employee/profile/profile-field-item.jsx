"use client";

export default function ProfileFieldItem({
  icon: Icon,
  label,
  value,
  badge,
  colSpan = 1,
  isMono = false,
  highlightColor,
}) {
  const isMissing =
    !value ||
    value === "Not provided" ||
    value === "Not specified" ||
    value === "Not assigned";

  return (
    <div
      className={`p-2.5 sm:p-3 rounded-md bg-slate-50/80 dark:bg-zinc-800/40 border border-border/40 space-y-0.5 min-w-0 ${
        colSpan === 2 ? "col-span-2" : colSpan === 3 ? "col-span-2 sm:col-span-3" : ""
      }`}
    >
      <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1.5 truncate">
        {Icon && <Icon className="size-3 text-muted-foreground/80 shrink-0" />}
        <span className="truncate">{label}</span>
      </span>
      <p
        className={`text-xs sm:text-sm truncate ${
          isMono && !isMissing ? "font-mono" : ""
        } ${
          isMissing
            ? "text-muted-foreground/60 font-normal italic"
            : highlightColor || "text-foreground font-semibold"
        }`}
      >
        {value || "Not provided"}
      </p>
      {badge && <div className="pt-0.5">{badge}</div>}
    </div>
  );
}
