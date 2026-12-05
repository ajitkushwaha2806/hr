import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/api/helpers/auth";
import dbConnect from "@/lib/db";
import Organization from "@/models/Organization";
import OfficeLocation from "@/models/OfficeLocation";
import User from "@/models/User";
import { attachSessionCookie } from "@/lib/auth/session";
import { withErrorHandler, BadRequestError } from "@/lib/api/response-handler";

export const POST = withErrorHandler(async (req) => {
  const { userId, dbUserId, user } = await getAuthContext();

  await dbConnect();
  const body = await req.json();
  const name = String(body?.name || "").trim();
  if (name.length < 2) {
    throw new BadRequestError("Please enter your organization or company name");
  }

  const email = (body?.email || user?.email || "").toLowerCase().trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    throw new BadRequestError("Please enter a valid company email address");
  }

  const rawPhone = String(body?.phone || "").trim();
  const phoneDigits = rawPhone.replace(/\D/g, "");
  if (rawPhone && (/[a-zA-Z]/.test(rawPhone) || phoneDigits.length < 10 || phoneDigits.length > 15)) {
    throw new BadRequestError("Please enter a valid 10 to 15 digit phone number");
  }

  const fullName = user?.name || "Admin";

  const orgId = `org_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const logo = String(body?.logo || "").trim() || "/assets/icons/hrbook-logo.png?v=2";
  const address = String(body?.address || "").trim();

  const parsedLat = Number(body?.latitude);
  const parsedLng = Number(body?.longitude);
  const hasValidCoords =
    body?.latitude !== "" &&
    body?.latitude !== null &&
    body?.latitude !== undefined &&
    body?.longitude !== "" &&
    body?.longitude !== null &&
    body?.longitude !== undefined &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const parsedRadius = Number(body?.radiusMeters);
  const radiusMeters =
    Number.isFinite(parsedRadius) && parsedRadius >= 10 && parsedRadius <= 5000
      ? Math.round(parsedRadius)
      : 200;

  const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const shiftStart = timePattern.test(String(body?.shiftStart || ""))
    ? String(body.shiftStart)
    : "10:00";
  const shiftEnd = timePattern.test(String(body?.shiftEnd || ""))
    ? String(body.shiftEnd)
    : "19:00";

  const parsedGrace = Number(body?.gracePeriod);
  const gracePeriod =
    Number.isFinite(parsedGrace) && parsedGrace >= 0 && parsedGrace <= 120
      ? Math.round(parsedGrace)
      : 15;

  const allowedDays = new Set([
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ]);
  const weeklyOffDays = Array.isArray(body?.weeklyOffDays)
    ? body.weeklyOffDays.filter((d) => allowedDays.has(d))
    : ["Saturday", "Sunday"];

  const org = await Organization.create({
    orgId,
    name,
    logo,
    email,
    phone: String(body?.phone || "").trim(),
    address,
    website: String(body?.website || "").trim(),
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
    latitude: hasValidCoords ? parsedLat : null,
    longitude: hasValidCoords ? parsedLng : null,
    radiusMeters,
    shiftStart,
    shiftEnd,
    gracePeriod,
    weeklyOffDays,
    companyName: name,
    companyEmail: email,
    companyPhone: String(body?.phone || "").trim(),
    companyAddress: address,
    address,
    companyWebsite: String(body?.website || "").trim(),
    companyLogo: logo,
    isActive: true,
  });

  const updatedUser = await User.findOneAndUpdate(
    { $or: [...(dbUserId ? [{ _id: dbUserId }] : []), { clerkId: userId }] },
    {
      $set: {
        clerkId: userId,
        email,
        name: fullName,
        avatar: user?.avatar || "",
        organizationId: orgId,
        role: "org:admin",
        employeeProfile: null,
        isOnboarded: true,
      },
      $push: {
        memberships: {
          organizationId: orgId,
          role: "org:admin",
          employeeProfile: null,
          joinedAt: new Date(),
        },
      },
    },
    { upsert: true, new: true }
  );

  const res = NextResponse.json(
    {
      success: true,
      message: "Organization created successfully",
      data: org,
    },
    { status: 201 }
  );

  await attachSessionCookie(res, updatedUser);
  return res;
});

