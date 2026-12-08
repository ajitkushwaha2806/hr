"use client";

import { createContext, useContext, useCallback, useEffect, useRef } from "react";
import axios from "axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";

const AuthContext = createContext({
  user: null,
  isLoaded: false,
  isSignedIn: false,
  refetchUser: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const identifiedUserId = useRef(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => {
      try {
        const res = await axios.get("/api/auth/me");
        return res.data?.data?.user || res.data?.user || null;
      } catch {
        return null;
      }
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const userId = typeof data?.id === "string" ? data.id.trim() : "";

    if (!userId) {
      identifiedUserId.current = null;
      return;
    }

    if (identifiedUserId.current === userId) return;

    if (identifiedUserId.current) {
      posthog.reset();
    }

    posthog.identify(userId, {
      ...(typeof data.email === "string" && data.email.trim() ? { email: data.email.trim() } : {}),
      ...(typeof data.name === "string" && data.name.trim() ? { name: data.name.trim() } : {}),
      ...(typeof data.role === "string" && data.role.trim() ? { role: data.role.trim() } : {}),
    });
    identifiedUserId.current = userId;
  }, [data?.id, data?.email, data?.name, data?.role]);

  const signOut = useCallback(async () => {
    try {
      await axios.post("/api/auth/logout");
    } finally {
      posthog.reset();
      identifiedUserId.current = null;
      queryClient.clear();
      router.replace("/sign-in");
    }
  }, [queryClient, router]);

  return (
    <AuthContext.Provider
      value={{
        user: data || null,
        isLoaded: !isLoading,
        isSignedIn: Boolean(data),
        refetchUser: refetch,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthUser() {
  return useContext(AuthContext);
}
