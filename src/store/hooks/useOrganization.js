"use client";

import axios from "axios";
import { useAuthUser } from "@/provider/auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export function useOrganization() {
  const queryClient = useQueryClient();
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuthUser();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["custom-organization"],
    enabled: Boolean(isAuthLoaded && isSignedIn),
    queryFn: async () => {
      try {
        const res = await axios.get("/api/organization");
        return res.data?.data || res.data || {};
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const updateMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await axios.post("/api/organization", payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["custom-organization"] });
    },
  });

  const switchMutation = useMutation({
    mutationFn: async (targetOrgId) => {
      const res = await axios.post("/api/organization/switch", { orgId: targetOrgId });
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  const orgId = data?.orgId || null;
  const orgName = data?.name || "HrBook.in";
  const orgLogo = data?.logo || "/assets/icons/hrbook-logo.png?v=2";

  const organization = orgId
    ? {
        id: orgId,
        orgId,
        name: orgName,
        companyName: orgName,
        imageUrl: orgLogo,
        logo: orgLogo,
        email: data?.email || "",
        phone: data?.phone || "",
        address: data?.address || "",
        website: data?.website || "",
        role: data?.membership?.role || "org:member",
      }
    : null;

  const organizations = Array.isArray(data?.organizations)
    ? data.organizations
    : organization
      ? [organization]
      : [];

  const membership = data?.membership || (organization ? { role: organization.role } : null);

  return {
    organization,
    organizations,
    membership,
    isLoaded: isAuthLoaded && (!isSignedIn || !isLoading),
    isLoading: !isAuthLoaded || (isSignedIn && isLoading),
    isSwitching: switchMutation.isPending,
    refetch,
    updateOrganization: updateMutation.mutateAsync,
    switchOrganization: switchMutation.mutateAsync,
  };
}

export default useOrganization;

