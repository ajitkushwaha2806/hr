"use client";

import { useEffect } from "react";
import { AppSidebar } from "./index";
import { MobileNav } from "./mobile-nav";
import Loader from "@/components/global/loader";
import { Breadcrumbs } from "../global/breadcrumb";
import { OrganizationHeader } from "./organization-header";
import { usePathname, useRouter } from "next/navigation";
import { useAuthUser } from "@/provider/auth";
import { useOnboarding } from "@/store/hooks/useOnboarding";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

const HIDE_SIDEBAR_ROUTES = [
  "/sign-in",
  "/sign-up",
  "/invite",
  "/privacy-policy",
  "/terms",
  "/onboarding",
  "/employee/onboarding",
  "/build-organization",
];

export function SidebarLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuthUser();
  const { isOnboarded, isLoading, error, isAdmin, needsOrganization } = useOnboarding();

  const isAuthRoute =
    pathname?.startsWith("/sign-in") ||
    pathname?.startsWith("/sign-up") ||
    pathname?.startsWith("/invite") ||
    pathname?.startsWith("/privacy-policy") ||
    pathname?.startsWith("/terms");
  const shouldHideSidebar = HIDE_SIDEBAR_ROUTES.some((route) => pathname?.startsWith(route));

  useEffect(() => {
    if (isAuthRoute) return;

    if (isAuthLoaded && !isSignedIn) {
      router.replace("/sign-in");
      return;
    }

    if (!isAuthLoaded || !isSignedIn || isLoading || error) return;

    if (isAdmin) {
      if (!pathname?.startsWith("/admin") && pathname !== "/build-organization") {
        router.replace("/admin/dashboard");
      }
    } else if (needsOrganization) {
      if (pathname !== "/build-organization") {
        router.replace("/build-organization");
      }
    } else {
      if (pathname?.startsWith("/admin")) {
        router.replace(isOnboarded ? "/employee/dashboard" : "/employee/onboarding");
      } else if (!isOnboarded) {
        if (pathname !== "/employee/onboarding" && pathname !== "/onboarding") {
          router.replace("/employee/onboarding");
        }
      } else {
        if (
          pathname === "/" ||
          pathname === "/dashboard" ||
          pathname === "/onboarding" ||
          pathname === "/employee/onboarding" ||
          pathname === "/build-organization"
        ) {
          router.replace("/employee/dashboard");
        }
      }
    }
  }, [isAuthLoaded, isSignedIn, isLoading, error, isAuthRoute, isAdmin, needsOrganization, isOnboarded, pathname, router]);

  if (!isAuthRoute) {
    if (isAuthLoaded && !isSignedIn) {
      return <Loader fullscreen />;
    }

    if (pathname === "/" || pathname === "/dashboard") {
      return <Loader fullscreen />;
    }

    if (!isLoading && !error && isAuthLoaded && isSignedIn) {
      if (isAdmin && !pathname?.startsWith("/admin") && pathname !== "/build-organization") {
        return <Loader fullscreen />;
      }

      if (
        !isAdmin &&
        !needsOrganization &&
        !isOnboarded &&
        pathname !== "/employee/onboarding" &&
        pathname !== "/onboarding" &&
        pathname !== "/build-organization"
      ) {
        return <Loader fullscreen />;
      }

      if (
        !isAdmin &&
        !needsOrganization &&
        isOnboarded &&
        (pathname === "/onboarding" ||
          pathname === "/employee/onboarding" ||
          pathname?.startsWith("/admin"))
      ) {
        return <Loader fullscreen />;
      }
    }
  }

  if (shouldHideSidebar) {
    return (
      <div className="min-h-screen w-full bg-gray-50/30 dark:bg-zinc-950 flex flex-col min-w-0">
        <main className="flex-1 overflow-auto min-w-0">
          {children}
        </main>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="flex-1 flex flex-col min-w-0 overflow-x-clip bg-gray-50/30 dark:bg-zinc-950 relative">
        <header className="sticky top-0 z-20 flex min-h-13 pt-safe shrink-0 items-center justify-between gap-2 border-b border-border/40 px-3 sm:px-4 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm transition-[width,height] ease-linear min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 py-2">
            <SidebarTrigger className="-ml-1 shrink-0" />
            <div className="h-3.5 w-px bg-border/60 mx-1 shrink-0" />
            <div className="min-w-0 truncate">
              <Breadcrumbs />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 py-1.5">
            <OrganizationHeader />
          </div>
        </header>

        <div className="flex-1 min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] sm:pb-0">
          {children}
        </div>
        <MobileNav />
      </SidebarInset>
    </SidebarProvider>
  );
}

export default SidebarLayout;
