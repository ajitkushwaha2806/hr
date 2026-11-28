"use client";
import { useState } from "react";
import { store } from "@/store";
import { Provider } from "react-redux";
import { AuthProvider } from "./auth";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAndroidBridge } from "@/hooks/useAndroidBridge";
import OfflineBanner from "@/components/global/offline-banner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import NotificationBanner from "@/components/global/notification-banner";

export function Providers({ children }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes fresh cache
            gcTime: 1000 * 60 * 15, // 15 minutes in memory
            retry: (failureCount, error) => {
              // Never retry client errors (404 Not Found, 401 Unauthorized, 403 Forbidden)
              const status = error?.response?.status || error?.status;
              if (status && status >= 400 && status < 500) {
                return false;
              }
              // Max 1 retry for transient network drops, never keep retrying in a loop
              return failureCount < 1;
            },
            retryDelay: 1000,
            refetchOnWindowFocus: false, // Stop refetching on tab/window switch
            refetchOnMount: false, // Instant render using cached memory data
            refetchOnReconnect: false,
          },
          mutations: {
            retry: false,
          },
        },
      }),
  );

  useAndroidBridge();

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <OfflineBanner />
            <NotificationBanner />
            {children}
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </Provider>
  );
}
