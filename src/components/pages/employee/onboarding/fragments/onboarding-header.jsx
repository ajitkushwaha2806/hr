"use client";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { LogOut, Edit3 } from "lucide-react";

export default function OnboardingHeader({
  organization,
  isOnboarded = false,
  isEditing = false,
  onEdit,
  onSignOut,
}) {
  const companyName = organization?.name || "HrBook.in";
  const hasCustomLogo = Boolean(
    organization?.logo &&
      organization.logo !== "/assets/icons/logo.png" &&
      !organization.logo.includes("hrbook-logo")
  );

  return (
    <header className="sticky top-0 z-30 pt-safe min-h-14 w-full border-b border-border/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2.5 py-2 min-w-0">
        <div className={`size-9 rounded-md overflow-hidden border border-border/50 shrink-0 ${hasCustomLogo ? "bg-white" : "bg-primary"}`}>
          <Image
            src={hasCustomLogo ? organization.logo : "/assets/icons/hrbook-logo.png?v=2"}
            alt={companyName}
            width={36}
            height={36}
            className="size-full object-cover"
            priority
            unoptimized
          />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground tracking-tight truncate">
            {companyName}
          </p>
          <p className="text-[11px] text-muted-foreground truncate">
            Employee Onboarding
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isOnboarded && !isEditing && onEdit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEdit}
            className="h-8.5 px-3 rounded-md text-xs font-semibold gap-1.5 border-border/60 hover:border-primary shrink-0 cursor-pointer"
          >
            <Edit3 className="size-3.5" />
            <span className="hidden sm:inline">Update Profile</span>
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onSignOut}
          className="h-8.5 px-2.5 sm:px-3 rounded-md text-xs font-semibold text-muted-foreground hover:text-foreground gap-1.5 shrink-0 cursor-pointer"
        >
          <LogOut className="size-3.5" />
          <span>Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
