"use client";

import { createContext, useContext, useCallback } from "react";
import axios from "axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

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

  const signOut = useCallback(async () => {
    try {
      await axios.post("/api/auth/logout");
    } finally {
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
