import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Employee from "@/models/Employee";
import { attachSessionCookie } from "@/lib/auth/session";
import { syncUserMemberships } from "@/lib/auth/membership";

export async function GET(req) {
  const url = new URL(req.url);
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_APP || url.origin || "http://localhost:3000").replace(/\/$/, "");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const storedState = req.cookies.get("hrbook_oauth_state")?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(`${baseUrl}/sign-in?error=google_oauth_failed`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/sign-in?error=google_not_configured`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(`${baseUrl}/sign-in?error=google_oauth_failed`);
    }

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    const email = String(profile?.email || "").toLowerCase().trim();
    if (!email) {
      return NextResponse.redirect(`${baseUrl}/sign-in?error=google_email_missing`);
    }

    await dbConnect();
    let user = await User.findOne({ email });
    const emp = await Employee.findOne({ email }).select("_id organizationId role").lean();

    if (!user) {
      user = await User.create({
        name: profile.name || email.split("@")[0],
        email,
        avatar: profile.picture || "",
        googleId: profile.sub || null,
        emailVerified: Boolean(profile.email_verified),
        authProviders: ["google"],
        role: emp?.role || "org:member",
        organizationId: emp?.organizationId || null,
        employeeProfile: emp?._id || null,
        isOnboarded: Boolean(emp),
      });
    } else {
      let dirty = false;
      if (!user.googleId && profile.sub) {
        user.googleId = profile.sub;
        dirty = true;
      }
      if (!user.avatar && profile.picture) {
        user.avatar = profile.picture;
        dirty = true;
      }
      if (!user.emailVerified && profile.email_verified) {
        user.emailVerified = true;
        dirty = true;
      }
      const providers = Array.isArray(user.authProviders) ? user.authProviders : [];
      if (!providers.includes("google")) {
        user.authProviders = [...providers, "google"];
        dirty = true;
      }
      if (!user.organizationId && emp?.organizationId) {
        user.organizationId = emp.organizationId;
        user.employeeProfile = emp._id;
        user.isOnboarded = true;
        dirty = true;
      }
      if (dirty) await user.save();
    }

    await syncUserMemberships(user);

    const res = NextResponse.redirect(`${baseUrl}/`);
    res.cookies.delete("hrbook_oauth_state");
    await attachSessionCookie(res, user);
    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(`${baseUrl}/sign-in?error=google_oauth_failed`);
  }
}
