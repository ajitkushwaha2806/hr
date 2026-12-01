import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/jwt";

const PUBLIC_PATHS = [
  "/sign-in",
  "/sign-up",
  "/invite",
  "/api/auth",
  "/api/sso/kravy",
  "/api/organization/invite",
  "/api/webhooks",
  "/api/departments",
  "/privacy-policy",
  "/terms",
];

function isPublicPath(pathname) {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function proxy(req) {
  try {
    const { pathname } = req.nextUrl;
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifySessionToken(token) : null;

    if (pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up")) {
      if (session?.userId) {
        const homeUrl = req.nextUrl.clone();
        homeUrl.pathname = "/";
        homeUrl.search = "";
        return NextResponse.redirect(homeUrl);
      }
      return NextResponse.next();
    }

    if (isPublicPath(pathname)) {
      return NextResponse.next();
    }

    if (!session?.userId) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { success: false, message: "Authentication required. Please sign in." },
          { status: 401 }
        );
      }
      const signInUrl = req.nextUrl.clone();
      signInUrl.pathname = "/sign-in";
      signInUrl.search = "";
      return NextResponse.redirect(signInUrl);
    }

    return NextResponse.next();
  } catch (err) {
    console.error("[proxy] Middleware error:", err);
    return NextResponse.next();
  }
}

export default proxy;

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)", "/"],
};
