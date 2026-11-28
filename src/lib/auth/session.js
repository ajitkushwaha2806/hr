import { cookies } from "next/headers";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS, signSessionToken, verifySessionToken } from "./jwt";

export { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS, signSessionToken, verifySessionToken };

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export async function attachSessionCookie(response, user) {
  const userId = user.clerkId || String(user._id);
  const token = await signSessionToken({
    userId,
    dbUserId: String(user._id),
    email: user.email,
    role: user.role || "org:member",
    organizationId: user.organizationId || null,
  });

  response.cookies.set({
    ...getSessionCookieOptions(),
    value: token,
  });

  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function getSessionFromCookies() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function getCurrentDbUser() {
  const session = await getSessionFromCookies();
  if (!session?.userId && !session?.dbUserId) return null;

  await dbConnect();
  const user = await User.findOne({
    $or: [
      ...(session.dbUserId ? [{ _id: session.dbUserId }] : []),
      ...(session.userId ? [{ clerkId: session.userId }] : []),
      ...(session.email ? [{ email: String(session.email).toLowerCase() }] : []),
    ],
  })
    .select("-passwordHash")
    .lean();

  if (!user || user.status === "SUSPENDED" || user.status === "INACTIVE") {
    return null;
  }

  const nameParts = String(user.name || "").trim().split(" ");
  return {
    ...user,
    id: user.clerkId || String(user._id),
    dbUserId: String(user._id),
    firstName: nameParts[0] || "",
    lastName: nameParts.slice(1).join(" "),
    imageUrl: user.avatar || "",
  };
}
