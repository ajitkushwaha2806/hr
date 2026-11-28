import { redirect } from "next/navigation";
import { getAuthContext, getAuthUser } from "@/lib/api/helpers/auth";
import { OnboardingService } from "@/services/backend/onboarding";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let target = "/sign-in";

  try {
    const authUser = await getAuthUser();
    if (authUser) {
      const { orgId, orgRole } = await getAuthContext();
      const status = await OnboardingService.getStatus(authUser, { orgId, orgRole });
      const roleStr = String(status?.user?.role || orgRole || "").toLowerCase();
      const isAdmin = Boolean(status?.user?.isAdmin) || roleStr.includes("admin");

      if (status?.needsOrganization) {
        target = "/build-organization";
      } else if (isAdmin) {
        target = "/admin/dashboard";
      } else if (status?.user?.isOnboarded) {
        target = "/employee/dashboard";
      } else {
        target = "/employee/onboarding";
      }
    }
  } catch {
    target = "/sign-in";
  }

  redirect(target);
}
