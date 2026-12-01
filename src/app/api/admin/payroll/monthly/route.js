import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import AttendancePunch from "@/models/AttendancePunch";
import CalendarDay from "@/models/CalendarDay";
import Leave from "@/models/Leave";
import OfficeLocation from "@/models/OfficeLocation";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse } from "@/lib/api/response-handler";
import { computePayslipBreakdown, normalizeSalaryStructure } from "@/lib/payroll/salary-structure";
import { getTodayDateString } from "@/lib/utils";

const MAX_MONTHLY_ALLOWED_LEAVES = 4;

const DAY_INDEX_TO_NAME = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/**
 * GET /api/admin/payroll/monthly?year=2026&month=11
 * Calculates month-wise attendance breakdown (present days + dates, half days,
 * absents as single 1x LOP, auto-adjusted against max 4 allowed leaves/month)
 * and expected salary for every employee in the organization.
 */
export const GET = withErrorHandler(async (req) => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  const { searchParams } = new URL(req.url);
  const todayStr = getTodayDateString("Asia/Kolkata");
  const [todayYear, todayMonth] = todayStr.split("-").map(Number);

  const parsedYear = parseInt(searchParams.get("year"), 10);
  const parsedMonth = parseInt(searchParams.get("month"), 10);

  const year =
    Number.isFinite(parsedYear) && parsedYear >= 2020 && parsedYear <= 2100
      ? parsedYear
      : todayYear;
  const month =
    Number.isFinite(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : todayMonth;

  const orgFilter = orgId
    ? {
        $or: [
          { organizationId: orgId },
          { organizationId: "default_org" },
          { organizationId: { $exists: false } },
          { organizationId: null },
        ],
      }
    : {};

  const empQuery = { ...orgFilter };
  if (
    callerContext?.isTeamLead &&
    !callerContext?.isAdmin &&
    Array.isArray(callerContext?.managedEmployeeIds)
  ) {
    empQuery._id = { $in: callerContext.managedEmployeeIds };
  }

  await dbConnect();

  const lastDay = new Date(year, month, 0).getDate();
  const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
  const startDate = `${monthPrefix}-01`;
  const endDate = `${monthPrefix}-${String(lastDay).padStart(2, "0")}`;

  const [employees, officeLocation, calendarDays, punches, leaves] = await Promise.all([
    Employee.find(empQuery)
      .select("employeeId firstName lastName name avatar email department designation status employmentType salary")
      .sort({ firstName: 1, lastName: 1 })
      .lean(),
    OfficeLocation.findOne(orgId ? { organizationId: orgId } : {})
      .select("salaryStructure weeklyOffDays")
      .lean(),
    CalendarDay.find({
      year,
      month,
      ...(orgId ? { organizationId: orgId } : {}),
    }).lean(),
    AttendancePunch.find({
      date: { $gte: startDate, $lte: endDate },
      ...(orgId ? { organizationId: orgId } : {}),
    }).lean(),
    Leave.find({
      status: "APPROVED",
      $or: [
        { startDate: { $gte: startDate, $lte: endDate } },
        { endDate: { $gte: startDate, $lte: endDate } },
        { month: monthPrefix },
      ],
      ...(orgId ? { organizationId: orgId } : {}),
    }).lean(),
  ]);

  const salaryStructure = normalizeSalaryStructure(officeLocation?.salaryStructure);
  const weeklyOffDays = Array.isArray(officeLocation?.weeklyOffDays)
    ? officeLocation.weeklyOffDays
    : ["Sunday"];

  const calendarMap = {};
  for (const cd of calendarDays) {
    calendarMap[cd.dateString] = cd;
  }

  // Group punches by employeeId -> date -> punch
  const punchByEmp = {};
  for (const p of punches) {
    const eid = p.employeeId?.toString();
    if (!eid) continue;
    if (!punchByEmp[eid]) punchByEmp[eid] = {};
    punchByEmp[eid][p.date] = p;
  }

  // Group approved leaves by employeeId -> date -> leaveDoc
  const leaveByEmp = {};
  for (const lv of leaves) {
    const eid = lv.employeeId?.toString();
    if (!eid || !lv.startDate || !lv.endDate) continue;
    if (!leaveByEmp[eid]) leaveByEmp[eid] = {};
    const start = new Date(lv.startDate);
    const end = new Date(lv.endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (ds >= startDate && ds <= endDate) {
        leaveByEmp[eid][ds] = lv;
      }
    }
  }

  // Precompute day calendar metadata for the month
  const monthDaysMeta = [];
  let calendarWorkingDaysCount = 0;
  for (let day = 1; day <= lastDay; day++) {
    const dateStr = `${monthPrefix}-${String(day).padStart(2, "0")}`;
    const calDay = calendarMap[dateStr];
    const dateObj = new Date(year, month - 1, day);
    const dayName = DAY_INDEX_TO_NAME[dateObj.getDay()];

    let dayType = calDay?.type;
    if (!dayType) {
      dayType = weeklyOffDays.includes(dayName) ? "WEEKLY_OFF" : "WORKING_DAY";
    }
    if (dayType === "WORKING_DAY") calendarWorkingDaysCount += 1;

    monthDaysMeta.push({
      day,
      dateStr,
      dayType,
      isFuture: dateStr > todayStr,
      isToday: dateStr === todayStr,
    });
  }

  let totalBasePayroll = 0;
  let totalExpectedSalary = 0;
  let totalLopDeduction = 0;
  let totalAdjustedLeaves = 0;

  const records = employees.map((emp) => {
    const eid = emp._id.toString();
    const empPunches = punchByEmp[eid] || {};
    const empLeaves = leaveByEmp[eid] || {};

    let workingDaysElapsed = 0;
    let fullDaysPresent = 0;
    let halfDaysPresent = 0;
    let absentDays = 0;
    let casualFullDays = 0;
    let casualHalfDays = 0;
    let lopFullDays = 0;
    let lopHalfDays = 0;

    const presentDates = [];
    const halfDayDates = [];
    const absentDates = [];
    const leaveDates = [];

    for (const meta of monthDaysMeta) {
      if (meta.dayType === "HOLIDAY" || meta.dayType === "WEEKLY_OFF" || meta.isFuture) {
        continue;
      }

      workingDaysElapsed += 1;
      const punch = empPunches[meta.dateStr];
      const leaveDoc = empLeaves[meta.dateStr];
      const hasPunch = Boolean(punch && punch.checkIn?.status === "SUCCESS");

      let durationMinutes = punch?.durationMinutes || 0;
      if (!durationMinutes && punch?.checkIn?.time && punch?.checkOut?.time) {
        durationMinutes = Math.max(
          0,
          Math.round(
            (new Date(punch.checkOut.time).getTime() - new Date(punch.checkIn.time).getTime()) /
              60000
          )
        );
      }

      // Priority 1: Admin manual override
      if (punch?.manualOverride?.isOverridden && punch.manualOverride.status) {
        const over = punch.manualOverride.status;
        if (over === "PRESENT") {
          fullDaysPresent += 1;
          presentDates.push(meta.day);
        } else if (over === "HALF_DAY") {
          halfDaysPresent += 1;
          halfDayDates.push(meta.day);
        } else if (over === "ABSENT") {
          absentDays += 1;
          absentDates.push(meta.day);
        } else if (over === "CASUAL_LEAVE") {
          casualFullDays += 1;
          leaveDates.push(meta.day);
        } else if (over === "LOP") {
          lopFullDays += 1;
          leaveDates.push(meta.day);
        }
        continue;
      }

      // Priority 2: Biometric punch
      if (hasPunch) {
        const hasCheckOut = Boolean(punch.checkOut?.time || punch.status === "COMPLETED");
        if (hasCheckOut) {
          if (durationMinutes >= 480) {
            fullDaysPresent += 1;
            presentDates.push(meta.day);
          } else if (durationMinutes >= 180) {
            halfDaysPresent += 1;
            halfDayDates.push(meta.day);
          } else {
            absentDays += 1;
            absentDates.push(meta.day);
          }
        } else if (!meta.isToday) {
          // Past day without checkout -> half day
          halfDaysPresent += 1;
          halfDayDates.push(meta.day);
        }
        continue;
      }

      // Priority 3: Approved leave
      if (leaveDoc) {
        const isLop = leaveDoc.type === "Loss of Pay";
        const isHalf =
          leaveDoc.dayType === "FIRST_HALF" || leaveDoc.dayType === "SECOND_HALF";
        leaveDates.push(meta.day);
        if (isLop) {
          if (isHalf) lopHalfDays += 1;
          else lopFullDays += 1;
        } else {
          if (isHalf) casualHalfDays += 1;
          else casualFullDays += 1;
        }
        continue;
      }

      // Priority 4: Past working day with no punch & no leave -> single absent (1x LOP)
      if (!meta.isToday) {
        absentDays += 1;
        absentDates.push(meta.day);
      }
    }

    const casualLeaveDays = casualFullDays + casualHalfDays * 0.5;
    const approvedLopDays = lopFullDays + lopHalfDays * 0.5;
    const halfDayLossDays = halfDaysPresent * 0.5;

    // Max 4 leaves allowed per month:
    // Even if employee didn't apply for leave and took absent/half-day, adjust against the 4-leave allowance.
    const totalNonLopLeavesAndAbsents = casualLeaveDays + absentDays + halfDayLossDays;
    const coveredByAllowance = Math.min(MAX_MONTHLY_ALLOWED_LEAVES, totalNonLopLeavesAndAbsents);
    const adjustedFromAbsent = Math.max(0, coveredByAllowance - casualLeaveDays);
    const uncoveredDays = Math.max(0, totalNonLopLeavesAndAbsents - coveredByAllowance);

    // Single LOP (1x) per uncovered absent + 0.5x per uncovered half day + any approved LOP
    const netLopDays = uncoveredDays + approvedLopDays;

    const monthlySalary = Math.max(0, Math.round(Number(emp.salary) || 0));
    const breakdown = computePayslipBreakdown(monthlySalary, salaryStructure, netLopDays, lastDay);

    totalBasePayroll += monthlySalary;
    totalExpectedSalary += breakdown.netSalary;
    totalLopDeduction += breakdown.lopAmount;
    totalAdjustedLeaves += adjustedFromAbsent;

    const fullName =
      `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || emp.name || "Employee";

    return {
      _id: eid,
      employeeId: emp.employeeId || "—",
      name: fullName,
      avatar: emp.avatar || "",
      email: emp.email || "",
      department: emp.department || "General",
      designation: emp.designation || "—",
      status: emp.status || "Active",
      monthlySalary,
      workingDaysElapsed,
      totalDaysInMonth: lastDay,
      fullDaysPresent,
      halfDaysPresent,
      effectivePresentDays: fullDaysPresent + halfDaysPresent * 0.5,
      absentDays,
      casualLeaveDays,
      approvedLopDays,
      adjustedFromAbsent,
      coveredByAllowance,
      netLopDays,
      presentDates,
      halfDayDates,
      absentDates,
      leaveDates,
      pf: breakdown.pf,
      pt: breakdown.pt,
      lopAmount: breakdown.lopAmount,
      totalDeductions: breakdown.totalDeductions,
      expectedSalary: breakdown.netSalary,
    };
  });

  return successResponse(
    {
      year,
      month,
      totalDaysInMonth: lastDay,
      calendarWorkingDaysCount,
      maxAllowedLeaves: MAX_MONTHLY_ALLOWED_LEAVES,
      salaryStructure,
      summary: {
        headcount: records.length,
        totalBasePayroll,
        totalExpectedSalary,
        totalLopDeduction,
        totalAdjustedLeaves,
      },
      records,
    },
    "Monthly payroll calculated successfully"
  );
});
