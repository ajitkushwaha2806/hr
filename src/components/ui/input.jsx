import * as React from "react";
import { cn } from "@/lib/utils";
import { Input as InputPrimitive } from "@base-ui/react/input";

function Input({ className, type, ...props }) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-zinc-900/50 px-3 py-1 text-sm transition-colors outline-none shadow-2xs file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground hover:border-gray-400 dark:hover:border-gray-600 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted/40 disabled:opacity-75 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
