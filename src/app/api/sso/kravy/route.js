import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Organization from "@/models/Organization";
import OfficeLocation from "@/models/OfficeLocation";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/jwt";

function getBaseUrl(req) {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}

/**
 * POST /api/sso/kravy
 * Server-to-server endpoint called by Kravy POS to provision/locate a user & org
 * in HRBook and return a short-lived (5 min) one-click SSO sign-in URL.
 */
export async function POST(req) {
  try {
    const secret = req.headers.get("x-kravy-secret");
    if (!process.env.KRAVY_SSO_SECRET || secret !== process.env.KRAVY_SSO_SECRET) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { email, name, phone, businessName } = body || {};

    if (!email) {
      return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(name || cleanEmail.split("@")[0] || "User").trim();
    const cleanPhone = String(phone || "").trim();
    const cleanBusinessName = String(businessName || "").trim();

    await dbConnect();

    let user = await User.findOne({ email: cleanEmail });

    if (!user) {
      user = await User.create({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        emailVerified: true,
        authProviders: ["kravy-sso"],
        role: "org:admin",
        status: "ACTIVE",
        isOnboarded: Boolean(cleanBusinessName),
      });
    } else {
      const updates = {};
      if (!user.name && cleanName) updates.name = cleanName;
      if (!user.phone && cleanPhone) updates.phone = cleanPhone;
      if (!Array.isArray(user.authProviders) || !user.authProviders.includes("kravy-sso")) {
        updates.$addToSet = { authProviders: "kravy-sso" };
      }
      if (Object.keys(updates).length > 0) {
        const { $addToSet, ...setFields } = updates;
        const updateDoc = {};
        if (Object.keys(setFields).length > 0) updateDoc.$set = setFields;
        if ($addToSet) updateDoc.$addToSet = $addToSet;
        user = await User.findByIdAndUpdate(user._id, updateDoc, { new: true });
      }
    }

    // Ensure organization exists if businessName was provided and user doesn't have one yet
    if (cleanBusinessName && !user.organizationId) {
      const orgId = `org_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const logo = "/assets/icons/hrbook-logo.png?v=2";

      await Organization.create({
        orgId,
        name: cleanBusinessName,
        logo,
        email: cleanEmail,
        phone: cleanPhone,
        isActive: true,
        subscription: {
          planId: "pending_trial",
          planName: "3-Day Trial (Payment Pending)",
          status: "PENDING_TRIAL",
          billingCycle: "monthly",
          maxEmployees: 10,
          trialUsed: false,
        },
      });

      await OfficeLocation.create({
        organizationId: orgId,
        officeName: "Headquarters",
        radiusMeters: 200,
        shiftStart: "10:00",
        shiftEnd: "19:00",
        gracePeriod: 15,
        weeklyOffDays: ["Saturday", "Sunday"],
        companyName: cleanBusinessName,
        companyEmail: cleanEmail,
        companyPhone: cleanPhone,
        companyLogo: logo,
        isActive: true,
      });

      user = await User.findByIdAndUpdate(
        user._id,
        {
          $set: {
            organizationId: orgId,
            role: "org:admin",
            isOnboarded: true,
          },
          $push: {
            memberships: {
              organizationId: orgId,
              role: "org:admin",
              joinedAt: new Date(),
            },
          },
        },
        { new: true }
      );
    }

    // Issue 5-minute SSO ticket
    const ticket = await signSessionToken(
      {
        purpose: "kravy_sso",
        dbUserId: String(user._id),
        email: user.email,
      },
      300
    );

    const baseUrl = getBaseUrl(req);
    const signInUrl = `${baseUrl}/api/sso/kravy?ticket=${encodeURIComponent(ticket)}`;

    return NextResponse.json({
      success: true,
      userId: String(user._id),
      clerkUserId: user.clerkId || String(user._id),
      signInUrl,
    });
  } catch (error) {
    console.error("Kravy SSO POST Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "SSO failed" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/sso/kravy?ticket=...
 * Browser/iframe endpoint that exchanges the 5-minute SSO ticket for an active
 * hrbook_session cookie and redirects directly to the HRBook dashboard.
 */
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const ticket = searchParams.get("ticket");

    if (!ticket) {
      return NextResponse.redirect(new URL("/sign-in?error=missing_ticket", req.url));
    }

    const payload = await verifySessionToken(ticket);
    if (!payload || payload.purpose !== "kravy_sso" || !payload.dbUserId) {
      return NextResponse.redirect(new URL("/sign-in?error=invalid_or_expired_ticket", req.url));
    }

    await dbConnect();
    const user = await User.findById(payload.dbUserId).select("-passwordHash").lean();

    if (!user || user.status === "SUSPENDED" || user.status === "INACTIVE") {
      return NextResponse.redirect(new URL("/sign-in?error=account_unavailable", req.url));
    }

    const sessionToken = await signSessionToken({
      userId: user.clerkId || String(user._id),
      dbUserId: String(user._id),
      email: user.email,
      role: user.role || "org:admin",
      organizationId: user.organizationId || null,
    });

    const redirectUrl = new URL("/", getBaseUrl(req));
    const response = NextResponse.redirect(redirectUrl);

    // SameSite=None in production allows the session cookie to work inside Kravy POS iframe
    const isProd = process.env.NODE_ENV === "production";
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      sameSite: isProd ? "none" : "lax",
      secure: isProd,
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Kravy SSO GET Error:", error);
    return NextResponse.redirect(new URL("/sign-in?error=sso_failed", req.url));
  }
}
