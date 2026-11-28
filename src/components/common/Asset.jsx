"use client";
import { cn } from "@/lib/utils";
import { useState } from "react";

function resolveInitials(name) {
    const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (parts.length === 0) return "E";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return parts
        .slice(0, 2)
        .map((p) => p[0])
        .join("")
        .toUpperCase();
}

export function Asset({
    src,
    asset,
    assetKey,
    alt = "",
    name = "",
    type = "avatar",
    className = "",
    imgClassName = "",
    loading = "lazy",
    ...props
}) {
    const rawInput = src !== undefined ? src : (asset !== undefined ? asset : assetKey);
    const [hasError, setHasError] = useState(false);

    const imageUrl = typeof rawInput === "string" ? rawInput : (rawInput?.url || rawInput?.src || "");
    const cleanClass =
        type === "avatar"
            ? className.replace(/\brounded-full\b/g, "rounded-md")
            : className;

    if (!imageUrl || hasError) {
        return (
            <div
                className={cn(
                    "relative flex items-center justify-center font-bold text-[11px] select-none overflow-hidden",
                    cleanClass,
                    type === "avatar"
                        ? "rounded-md bg-primary/10 text-primary border border-primary/20"
                        : "bg-slate-100 dark:bg-zinc-800 text-muted-foreground"
                )}
            >
                {resolveInitials(name)}
            </div>
        );
    }

    return (
        <div className={cn("relative overflow-hidden bg-slate-50 dark:bg-zinc-900 flex items-center justify-center select-none", cleanClass, type === "avatar" && "rounded-md")}>
            <img
                src={imageUrl}
                alt={alt || name || "Asset"}
                onError={() => setHasError(true)}
                loading={loading}
                decoding="async"
                className={cn("h-full w-full object-cover", imgClassName)}
                {...props}
            />
        </div>
    );
}

export default Asset;
