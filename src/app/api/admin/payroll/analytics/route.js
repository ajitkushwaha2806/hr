import dbConnect from "@/lib/db";
import Employee from "@/models/Employee";
import { getAuthContext, getAuthUser, getUserRoleContext } from "@/lib/api/helpers/auth";
import { withErrorHandler, successResponse, ForbiddenError } from "@/lib/api/response-handler";

/**
 * GET /api/admin/payroll/analytics
 * Returns organization-wide payroll analytics across all employees (independent of table pagination).
 */
export const GET = withErrorHandler(async () => {
  const { orgId, orgRole } = await getAuthContext();
  const clerkUser = await getAuthUser();
  const callerContext = await getUserRoleContext(clerkUser, orgId, orgRole);

  if (!callerContext?.isAdmin) {
    throw new ForbiddenError("Admin access required to view payroll analytics.");
  }

  const matchQuery = {};
  if (orgId) {
    matchQuery.$or = [
      { organizationId: orgId },
      { organizationId: "default_org" },
      { organizationId: { $exists: false } },
      { organizationId: null },
    ];
  }

  if (callerContext?.isTeamLead && !callerContext?.isAdmin && Array.isArray(callerContext?.managedEmployeeIds)) {
    matchQuery._id = { $in: callerContext.managedEmployeeIds };
  }

  await dbConnect();

  const employees = await Employee.find(matchQuery)
    .select("salary department status")
    .lean();

  let totalMonthlyPayroll = 0;
  let totalStatutoryDeductions = 0;
  let totalNetPayable = 0;
  let activePaidCount = 0;
  const deptTotals = {};
  const deptCounts = {};

  for (const emp of employees) {
    const s = Math.max(0, Number(emp.salary) || 0);
    totalMonthlyPayroll += s;

    const basic = Math.round(s * 0.5);
    const pf = s >= 15000 ? Math.min(1800, Math.round(basic * 0.12)) : 0;
    const pt = s > 10000 ? 200 : 0;
    totalStatutoryDeductions += pf + pt;
    totalNetPayable += Math.max(0, s - pf - pt);

    if (s > 0) activePaidCount += 1;

    const dept = emp.department || "General";
    deptTotals[dept] = (deptTotals[dept] || 0) + s;
    deptCounts[dept] = (deptCounts[dept] || 0) + 1;
  }

  const headcount = employees.length;
  const avgMonthly = headcount > 0 ? Math.round(totalMonthlyPayroll / headcount) : 0;
  const annualizedTotal = totalMonthlyPayroll * 12;

  const topDepartments = Object.entries(deptTotals)
    .map(([name, total]) => {
      const count = deptCounts[name] || 0;
      return {
        name,
        total,
        count,
        avg: count > 0 ? Math.round(total / count) : 0,
        share: totalMonthlyPayroll > 0 ? Math.round((total / totalMonthlyPayroll) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  return successResponse(
    {
      headcount,
      activePaidCount,
      totalMonthlyPayroll,
      annualizedTotal,
      avgMonthly,
      totalStatutoryDeductions,
      totalNetPayable,
      topDepartments,
    },
    "Payroll analytics fetched successfully"
  );
});

