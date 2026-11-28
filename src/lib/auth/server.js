import { cookies } from "next/headers";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  getSessionCookieOptions,
} from "./session";

export async function getSessionPayload() {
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
  const payload = await getSessionPayload();
  if (!payload?.userId) return null;

  await dbConnect();
  const user = await User.findById(payload.userId).lean();
  if (!user || user.status === "SUSPENDED" || user.status === "INACTIVE") {
    return null;
  }
  return user;
}

export async function setSessionCookie(response, user) {
  const userId = String(user._id);
  const token = await signSessionToken({
    userId,
    email: user.email,
    role: user.role || "org:member",
    organizationId: user.organizationId || null,
  });

  response.cookies.set({
    ...getSessionCookieOptions(),
    value: token,
  });
  return token;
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
}
