"use client";
import Link from "next/link";
import Image from "next/image";
import { NavUser } from "./nav-user";
import { NavMain } from "./nav-main";
import { useAuthUser } from "@/provider/auth";
import { usePathname } from "next/navigation";
import { useEmployeeProfile } from "@/store/hooks/useEmployee";
import { ADMIN_SIDEBAR_CONFIG, EMPLOYEE_SIDEBAR_CONFIG } from "@/constants/sidebar";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail, SidebarSeparator } from "@/components/ui/sidebar";

export function AppSidebar(props) {
  const { user, isLoaded } = useAuthUser();
  const pathname = usePathname();
  const { employee } = useEmployeeProfile();

  const isAdmin = pathname?.startsWith("/admin");
  const isTeamLead = Boolean(
    employee?.isTeamLead ||
    employee?.role === "TEAM_LEAD" ||
    employee?.role === "org:admin"
  );

  const activeConfig = isAdmin ? ADMIN_SIDEBAR_CONFIG : EMPLOYEE_SIDEBAR_CONFIG;
  const filteredNavItems = (activeConfig?.navMain?.items || []).filter(
    (item) => !item.teamLeadOnly || isTeamLead
  );

  const sidebarConfig = {
    user: {
      avatar: user?.imageUrl || "",
      name: user?.fullName || user?.firstName || "User",
      email: user?.primaryEmailAddress?.emailAddress || "",
    },
  };

  return (
    <Sidebar collapsible="icon" {...props} className="bg-sidebar border-r border-border/40">
      <SidebarHeader className="p-0 group-data-[collapsible=icon]:p-2 group-data-[collapsible=icon]:items-center">
        <Link
          href="/"
          className="block w-full rounded-none overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary group/logo"
        >
          {/* Wide Banner Logo (Expanded Sidebar) */}
          <div className="w-full h-[72px] px-6 py-4 rounded-none overflow-hidden bg-primary flex items-center justify-center group-data-[collapsible=icon]:hidden">
            <div className="relative w-full h-full">
              <Image
                src="/assets/icons/hrbook-sidebar-banner.png?v=2"
                alt="HrBook.in - Attendance. Payroll. HR."
                fill
                className="object-contain object-center group-hover/logo:scale-[1.02] transition-transform"
                priority
                unoptimized
              />
            </div>
          </div>

          {/* Square Icon (Collapsed Sidebar) */}
          <div className="hidden group-data-[collapsible=icon]:flex size-9 p-1 rounded-none overflow-hidden bg-primary items-center justify-center mx-auto">
            <Image
              src="/assets/icons/hrbook-logo.png?v=4"
              alt="HrBook.in"
              width={36}
              height={36}
              className="size-full object-contain"
              priority
              unoptimized
            />
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator className="mx-0 my-0 bg-border/40 group-data-[collapsible=icon]:mx-1" />

      <SidebarContent className="px-1.5 py-1 group-data-[collapsible=icon]:px-0">
        <NavMain
          title={activeConfig?.navMain?.title}
          items={filteredNavItems}
        />
      </SidebarContent>

      <SidebarSeparator className="mx-3 my-1.5 bg-border/40 group-data-[collapsible=icon]:mx-1" />
      {isLoaded && (
        <SidebarFooter className="p-3 pt-1.5 group-data-[collapsible=icon]:p-1.5 group-data-[collapsible=icon]:items-center flex flex-col gap-2">
          <NavUser
            user={sidebarConfig?.user}
            menuItems={activeConfig?.navUserItems}
          />
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  );
}
