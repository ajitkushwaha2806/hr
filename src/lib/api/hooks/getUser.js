import { UnauthorizedError } from "@/lib/api/response-handler";
import { getCurrentDbUser } from "@/lib/auth/session";

export async function getUser({ required = true } = {}) {
  const user = await getCurrentDbUser();

  if (!user) {
    if (required) {
      throw new UnauthorizedError("Please log in first to continue!");
    }
    return null;
  }

  return {
    id: user.id,
    dbUserId: user.dbUserId,
    email: user.email || "",
    name: user.name || "",
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    imageUrl: user.avatar || "",
    publicMetadata: { role: user.role },
  };
}
