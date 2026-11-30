import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import AttendancePunch from "@/models/AttendancePunch";
import AttendanceCorrection from "@/models/AttendanceCorrection";
import { OfficeLocationService } from "@/services/backend/location";
import {
  BadRequestError,
  NotFoundError,
  ConflictError,
} from "@/lib/api/response-handler";

function parseShiftDateTime(dateStr, timeStr, fallbackHour, fallbackMinute) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const parts = String(timeStr || "").split(":").map(Number);
  const hh = Number.isFinite(parts[0]) ? parts[0] : fallbackHour;
  const mm = Number.isFinite(parts[1]) ? parts[1] : fallbackMinute;
  // Construct IST (+05:30) timestamp cleanly
  const iso = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+05:30`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export class AttendanceCorrectionService {
  static async resolveEmployee(clerkUser, organizationId) {
    await dbConnect();
    const userId = clerkUser?.id;
    const email = (
      clerkUser?.primaryEmailAddress?.emailAddress ||
      clerkUser?.emailAddresses?.[0]?.emailAddress ||
      ""
    )
      .toLowerCase()
      .trim();

    let employee = null;
    if (userId) {
      employee = await Employee.findOne({ clerkId: userId, organizationId }).lean();
      if (!employee) {
        employee = await Employee.findOne({ clerkId: userId }).lean();
      }
    }
    if (!employee && email) {
      employee = await Employee.findOne({ email, organizationId }).lean();
      if (!employee) {
        employee = await Employee.findOne({ email }).lean();
      }
    }

    if (!employee) {
      throw new NotFoundError("Employee profile not found. Please complete onboarding first.");
    }
    return employee;
  }

  static async requestCorrection(clerkUser, organizationId, payload = {}) {
    const employee = await this.resolveEmployee(clerkUser, organizationId);
    const targetOrgId = employee.organizationId || organizationId;

    const date = String(payload.date || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestError("Please select a valid date (YYYY-MM-DD)");
    }

    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    if (date > todayStr) {
      throw new BadRequestError("Cannot request attendance correction for a future date");
    }

    const reason = String(payload.reason || "").trim();
    if (reason.length < 5) {
      throw new BadRequestError("Please enter a clear reason (at least 5 characters)");
    }

    const existingPending = await AttendanceCorrection.findOne({
      organizationId: targetOrgId,
      employeeId: employee._id,
      date,
      status: "PENDING",
    }).lean();

    if (existingPending) {
      throw new ConflictError(`You already have a pending correction request for ${date}`);
    }

    const empName =
      employee.name ||
      `${employee.firstName || ""} ${employee.lastName || ""}`.trim() ||
      employee.email ||
      "Employee";

    const allowedRequested = new Set(["PRESENT", "HALF_DAY", "CHECK_OUT_FIX"]);
    const requestedStatus = allowedRequested.has(String(payload.requestedStatus || "").toUpperCase())
      ? String(payload.requestedStatus).toUpperCase()
      : "PRESENT";

    const doc = await AttendanceCorrection.create({
      organizationId: targetOrgId,
      employeeId: employee._id,
      clerkId: employee.clerkId || clerkUser?.id || null,
      employeeName: empName,
      employeeEmail: employee.email || "",
      department: employee.department || "General",
      avatar: employee.avatar || "",
      date,
      currentStatus: String(payload.currentStatus || "").trim(),
      requestedStatus,
      reason,
      status: "PENDING",
      appliedAt: new Date(),
    });

    return doc;
  }

  static async getEmployeeCorrections(clerkUser, organizationId) {
    const employee = await this.resolveEmployee(clerkUser, organizationId);
    const targetOrgId = employee.organizationId || organizationId;

    const corrections = await AttendanceCorrection.find({
      organizationId: targetOrgId,
      employeeId: employee._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    const stats = {
      total: corrections.length,
      pending: corrections.filter((c) => c.status === "PENDING").length,
      approved: corrections.filter((c) => c.status === "APPROVED").length,
      rejected: corrections.filter((c) => c.status === "REJECTED").length,
    };

    return { corrections, stats };
  }

  static async getAdminCorrections(organizationId, { status = "all" } = {}) {
    await dbConnect();
    const all = await AttendanceCorrection.find({ organizationId })
      .sort({ createdAt: -1 })
      .lean();

    const stats = {
      total: all.length,
      pending: all.filter((c) => c.status === "PENDING").length,
      approved: all.filter((c) => c.status === "APPROVED").length,
      rejected: all.filter((c) => c.status === "REJECTED").length,
    };

    const filtered =
      status && status !== "all"
        ? all.filter((c) => c.status === status.toUpperCase())
        : all;

    // Pending requests first, then newest
    filtered.sort((a, b) => {
      if (a.status === "PENDING" && b.status !== "PENDING") return -1;
      if (a.status !== "PENDING" && b.status === "PENDING") return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return { corrections: filtered, stats };
  }

  static async reviewCorrection(correctionId, organizationId, payload = {}) {
    await dbConnect();
    const correction = await AttendanceCorrection.findOne({
      _id: correctionId,
      organizationId,
    });

    if (!correction) {
      throw new NotFoundError("Attendance correction request not found");
    }

    if (correction.status !== "PENDING") {
      throw new BadRequestError(`Request has already been ${correction.status.toLowerCase()}`);
    }

    const action = String(payload.action || "").toUpperCase();
    if (action !== "APPROVE" && action !== "REJECT") {
      throw new BadRequestError("Action must be APPROVE or REJECT");
    }

    const adminRemarks = String(payload.adminRemarks || "").trim();
    if (action === "REJECT" && adminRemarks.length < 3) {
      throw new BadRequestError("Please provide a brief reason when rejecting a request");
    }

    correction.status = action === "APPROVE" ? "APPROVED" : "REJECTED";
    correction.adminRemarks =
      adminRemarks || (action === "APPROVE" ? "Approved by Admin" : "");
    correction.reviewedBy = payload.reviewedBy || "Admin";
    correction.reviewedAt = new Date();
    await correction.save();

    // If approved, update/create AttendancePunch as MANUAL_OVERRIDE so attendance is corrected
    if (action === "APPROVE") {
      const [officeLocation, employee, existingPunch] = await Promise.all([
        OfficeLocationService.getOfficeLocation(organizationId),
        Employee.findById(correction.employeeId).select("avatar clerkId").lean(),
        AttendancePunch.findOne({
          organizationId,
          employeeId: correction.employeeId,
          date: correction.date,
        }),
      ]);

      const lat = Number(officeLocation?.latitude) || 0;
      const lng = Number(officeLocation?.longitude) || 0;
      const selfieUrl = employee?.avatar || correction.avatar || "manual-override";
      const checkInTime =
        existingPunch?.checkIn?.time ||
        parseShiftDateTime(correction.date, officeLocation?.shiftStart, 10, 0);
      const halfDayMinutes = Math.round((Number(officeLocation?.halfDayHours) || 4.5) * 60);
      const checkOutTime =
        correction.requestedStatus === "HALF_DAY"
          ? new Date(new Date(checkInTime).getTime() + halfDayMinutes * 60000)
          : existingPunch?.checkOut?.time ||
            parseShiftDateTime(correction.date, officeLocation?.shiftEnd, 19, 0);

      const durationMinutes =
        correction.requestedStatus === "HALF_DAY"
          ? halfDayMinutes
          : Math.max(
              60,
              Math.round((new Date(checkOutTime).getTime() - new Date(checkInTime).getTime()) / 60000)
            );

      const manualCheckIn = existingPunch?.checkIn
        ? {
            ...existingPunch.checkIn.toObject(),
            verificationMethod: "MANUAL_OVERRIDE",
            status: "SUCCESS",
            withinGeofence: true,
            faceMatched: true,
          }
        : {
            time: checkInTime,
            latitude: lat,
            longitude: lng,
            accuracyMeters: 0,
            distanceMeters: 0,
            withinGeofence: true,
            selfieUrl,
            faceMatchConfidence: 100,
            faceMatched: true,
            verificationMethod: "MANUAL_OVERRIDE",
            status: "SUCCESS",
          };

      const manualCheckOut = existingPunch?.checkOut
        ? {
            ...existingPunch.checkOut.toObject(),
            verificationMethod: "MANUAL_OVERRIDE",
            status: "SUCCESS",
            withinGeofence: true,
            faceMatched: true,
          }
        : {
            time: checkOutTime,
            latitude: lat,
            longitude: lng,
            accuracyMeters: 0,
            distanceMeters: 0,
            withinGeofence: true,
            selfieUrl,
            faceMatchConfidence: 100,
            faceMatched: true,
            verificationMethod: "MANUAL_OVERRIDE",
            status: "SUCCESS",
          };

      await AttendancePunch.findOneAndUpdate(
        {
          organizationId,
          employeeId: correction.employeeId,
          date: correction.date,
        },
        {
          $set: {
            clerkId: correction.clerkId || employee?.clerkId || null,
            checkIn: manualCheckIn,
            checkOut: manualCheckOut,
            durationMinutes,
            status: "COMPLETED",
            notes: `Attendance corrected via Admin Approval: ${correction.reason}`,
          },
        },
        { upsert: true, new: true }
      );
    }

    return correction;
  }
}
