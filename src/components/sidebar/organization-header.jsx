"use client";

import { useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Building2, ChevronsUpDown, Plus, Check, UserPlus } from "lucide-react";
import { useOrganization } from "@/store/hooks/useOrganization";
import useNotification from "@/store/hooks/useNotification";
import InviteMemberSheet from "./invite-member-sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function OrgLogo({ logo, name }) {
  return (
    <div className="relative size-5 rounded-md overflow-hidden bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
      {logo && logo !== "/assets/icons/logo.png" ? (
        <Image src={logo} alt={name} fill className="object-contain p-0.5" unoptimized />
      ) : (
        <Building2 className="size-3 text-primary" />
      )}
    </div>
  );
}

export function OrganizationHeader() {
  const { organization, organizations, membership, isLoading, isSwitching, switchOrganization } =
    useOrganization();
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const notify = useNotification();
  const isAdmin =
    pathname?.startsWith("/admin") ||
    String(membership?.role || "").toLowerCase().includes("admin");

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-border/50 bg-muted/30 animate-pulse text-xs text-muted-foreground">
        <Building2 className="size-3.5 opacity-50" />
        <span className="w-24 h-3 bg-muted-foreground/20 rounded" />
      </div>
    );
  }

  const orgName = organization?.name || "HrBook.in";
  const orgLogo = organization?.logo || "/assets/icons/hrbook-logo.png?v=3";

  const handleSwitch = async (targetOrg) => {
    if (!targetOrg?.orgId || targetOrg.orgId === organization?.orgId || isSwitching) return;
    try {
      const switched = await switchOrganization(targetOrg.orgId);
      notify.success(`Switched to ${targetOrg.name}`);
      const targetRole = String(switched?.role || targetOrg.role || "").toLowerCase();
      router.replace(targetRole.includes("admin") ? "/admin/dashboard" : "/employee/dashboard");
      router.refresh();
    } catch {
      notify.error("Failed to switch organization");
    }
  };

  if (!isAdmin && organizations.length <= 1) {
    return (
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md border border-border/50 bg-muted/20 shadow-2xs max-w-[155px] sm:max-w-[220px]">
        <OrgLogo logo={orgLogo} name={orgName} />
        <span className="text-xs font-medium text-foreground truncate">
          {orgName}
        </span>
        <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
      </div>
    );
  }

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            disabled={isSwitching}
            className="group flex items-center gap-1.5 px-2 py-1 rounded-md border border-border/60 hover:border-primary/40 bg-card hover:bg-primary/5 transition-all shadow-2xs cursor-pointer max-w-[160px] sm:max-w-[230px]"
            title="Switch or add organization"
          />
        }
      >
        <OrgLogo logo={orgLogo} name={orgName} />

        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <span className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
            {orgName}
          </span>
          <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
        </div>

        <ChevronsUpDown className="size-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-64 rounded-md border border-border/60 bg-popover/95 backdrop-blur-xl p-1.5 shadow-xl"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
            Organizations
          </DropdownMenuLabel>

          {organizations.map((org) => {
            const isActive = org.orgId === organization?.orgId;
            return (
              <DropdownMenuItem
                key={org.orgId || org.name}
                onClick={() => handleSwitch(org)}
                className="flex items-center justify-between gap-2 px-2 py-2 rounded-md text-xs cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <OrgLogo logo={org.logo} name={org.name} />
                  <span
                    className={`truncate ${
                      isActive ? "font-bold text-primary" : "font-medium text-foreground"
                    }`}
                  >
                    {org.name}
                  </span>
                </div>
                {isActive && <Check className="size-3.5 text-primary shrink-0" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1 bg-border/50" />

        <DropdownMenuGroup className="space-y-0.5">
          {isAdmin && (
            <DropdownMenuItem
              onClick={() => setIsInviteOpen(true)}
              className="flex items-center gap-2 px-2 py-2 rounded-md text-xs font-semibold text-foreground cursor-pointer"
            >
              <div className="size-5 rounded-md bg-muted border border-border/60 flex items-center justify-center shrink-0">
                <UserPlus className="size-3 text-muted-foreground" />
              </div>
              <span>Invite Member</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => router.push("/build-organization")}
            className="flex items-center gap-2 px-2 py-2 rounded-md text-xs font-semibold text-primary cursor-pointer"
          >
            <div className="size-5 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <Plus className="size-3 text-primary" />
            </div>
            <span>Add Organization</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>

    <InviteMemberSheet
      isOpen={isInviteOpen}
      onClose={() => setIsInviteOpen(false)}
      organizationName={orgName}
    />
    </>
  );
}
