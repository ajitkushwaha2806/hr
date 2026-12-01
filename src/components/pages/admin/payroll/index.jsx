"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import axios from "axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Wallet,
  TrendingUp,
  Users,
  Landmark,
  Search,
  X,
  Save,
  FileText,
  RefreshCw,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  BarChart3,
  CalendarDays,
  Check,
  Clock,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEmployees } from "@/store/hooks/useEmployee";
import useNotification from "@/store/hooks/useNotification";
import PayslipModal from "@/components/pages/admin/employees/modals/payslip-modal";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatDayRanges(days = []) {
  if (!Array.isArray(days) || days.length === 0) return "";
  const sorted = [...days].sort((a, b) => a - b);
  const ranges = [];
  let start = sorted[0];
  let end = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}–${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push(start === end ? `${start}` : `${start}–${end}`);
  return ranges.join(", ");
}

function formatINR(amount) {
  const num = Number(amount) || 0;
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

function formatCompactINR(amount) {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  return formatINR(num);
}

function estimateDeductions(monthlySalary) {
  const s = Math.max(0, Number(monthlySalary) || 0);
  const basic = Math.round(s * 0.5);
  const pf = s >= 15000 ? Math.min(1800, Math.round(basic * 0.12)) : 0;
  const pt = s > 10000 ? 200 : 0;
  const net = Math.max(0, s - pf - pt);
  return { basic, pf, pt, totalDeductions: pf + pt, net };
}

function PayrollAvatar({ avatar, name }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = (name || "E")
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (avatar && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatar}
        alt={name}
        onError={() => setImgFailed(true)}
        className="size-8 rounded-md object-cover border border-border/70 shrink-0 shadow-2xs"
      />
    );
  }

  return (
    <div className="size-8 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-[11px] shrink-0">
      {initials || "E"}
    </div>
  );
}

export default function PayrollManagement() {
  const notify = useNotification();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("payroll");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // { [empId]: { salary: number, origSalary: number } }
  const [draftSalaries, setDraftSalaries] = useState({});
  const [isSavingBulk, setIsSavingBulk] = useState(false);
  const [payslipEmployee, setPayslipEmployee] = useState(null);

  const nowDate = useMemo(() => new Date(), []);
  const [selectedYear, setSelectedYear] = useState(() => nowDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(() => nowDate.getMonth() + 1);
  const [monthlySearch, setMonthlySearch] = useState("");

  // Debounce search query before hitting /api/employees
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Server-side paginated & filtered employee query
  const {
    employees = [],
    total = 0,
    totalPages = 1,
    isLoading,
    isFetching,
    refetch,
  } = useEmployees({
    status: "all",
    department: departmentFilter,
    search: debouncedSearch,
    page,
    limit,
  });

  // Org-wide payroll analytics (accurate across all pages)
  const {
    data: orgAnalytics,
    refetch: refetchAnalytics,
  } = useQuery({
    queryKey: ["payroll-analytics"],
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const res = await axios.get("/api/admin/payroll/analytics");
      return res?.data?.data || res?.data || {};
    },
  });

  // Month-wise attendance & expected salary calculation (single LOP, max 4 leaves auto-adjusted)
  const {
    data: monthlyPayroll,
    isLoading: isMonthlyLoading,
    isFetching: isMonthlyFetching,
    refetch: refetchMonthly,
  } = useQuery({
    queryKey: ["payroll-monthly", selectedYear, selectedMonth],
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const res = await axios.get(
        `/api/admin/payroll/monthly?year=${selectedYear}&month=${selectedMonth}`
      );
      return res?.data?.data || res?.data || {};
    },
  });

  const monthlyByEmpId = useMemo(() => {
    const map = {};
    for (const rec of monthlyPayroll?.records || []) {
      map[rec._id] = rec;
    }
    return map;
  }, [monthlyPayroll]);

  const filteredMonthlyRecords = useMemo(() => {
    const list = monthlyPayroll?.records || [];
    const q = monthlySearch.toLowerCase().trim();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.name?.toLowerCase().includes(q) ||
        r.employeeId?.toLowerCase().includes(q) ||
        r.department?.toLowerCase().includes(q) ||
        r.designation?.toLowerCase().includes(q)
    );
  }, [monthlyPayroll, monthlySearch]);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const getEffectiveSalary = useCallback(
    (emp) => {
      const draft = draftSalaries[emp._id];
      if (draft) return Number(draft.salary) || 0;
      return Math.round(Number(emp.salary) || 0);
    },
    [draftSalaries]
  );

  // Pending updates across all pages
  const pendingUpdates = useMemo(() => {
    const list = [];
    for (const [id, entry] of Object.entries(draftSalaries)) {
      const newVal = Math.max(0, Math.round(Number(entry.salary) || 0));
      const origVal = Math.round(Number(entry.origSalary) || 0);
      if (newVal !== origVal) {
        list.push({ id, salary: newVal, origSalary: origVal });
      }
    }
    return list;
  }, [draftSalaries]);

  // Live analytics combining org-wide DB totals + pending unsaved draft deltas
  const analytics = useMemo(() => {
    const baseMonthly = Number(orgAnalytics?.totalMonthlyPayroll || 0);
    const headcount = Number(orgAnalytics?.headcount || total || 0);
    const activePaidCount = Number(orgAnalytics?.activePaidCount || 0);
    const baseStatutory = Number(orgAnalytics?.totalStatutoryDeductions || 0);
    const baseNet = Number(orgAnalytics?.totalNetPayable || 0);

    let monthlyDelta = 0;
    let statutoryDelta = 0;
    let netDelta = 0;

    for (const item of pendingUpdates) {
      monthlyDelta += item.salary - item.origSalary;
      const origEst = estimateDeductions(item.origSalary);
      const newEst = estimateDeductions(item.salary);
      statutoryDelta += newEst.totalDeductions - origEst.totalDeductions;
      netDelta += newEst.net - origEst.net;
    }

    const currentMonthlyTotal = Math.max(0, baseMonthly + monthlyDelta);
    const annualizedTotal = currentMonthlyTotal * 12;
    const avgMonthly = headcount > 0 ? Math.round(currentMonthlyTotal / headcount) : 0;
    const totalStatutoryDeductions = Math.max(0, baseStatutory + statutoryDelta);
    const totalNetPayable = Math.max(0, baseNet + netDelta);

    return {
      headcount,
      activePaidCount,
      currentMonthlyTotal,
      annualizedTotal,
      avgMonthly,
      totalStatutoryDeductions,
      totalNetPayable,
      monthlyDelta,
      topDepartments: orgAnalytics?.topDepartments || [],
    };
  }, [orgAnalytics, total, pendingUpdates]);

  const handleSalaryChange = (emp, rawValue) => {
    const origSalary = Math.round(Number(emp.salary) || 0);
    const cleaned = rawValue === "" ? 0 : Math.max(0, Number(rawValue));
    if (Number.isNaN(cleaned)) return;

    setDraftSalaries((prev) => ({
      ...prev,
      [emp._id]: { salary: cleaned, origSalary },
    }));
  };

  const handleDiscardAll = () => {
    setDraftSalaries({});
  };

  const handleSaveBulk = async () => {
    if (pendingUpdates.length === 0) return;

    try {
      setIsSavingBulk(true);
      await axios.patch("/api/admin/payroll/bulk-update", {
        updates: pendingUpdates.map(({ id, salary }) => ({ id, salary })),
      });

      setDraftSalaries({});
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["employees"] }),
        queryClient.invalidateQueries({ queryKey: ["payroll-analytics"] }),
        queryClient.invalidateQueries({ queryKey: ["payroll-monthly"] }),
        queryClient.invalidateQueries({ queryKey: ["payslip-modal-db"] }),
      ]);
      await Promise.all([refetch?.(), refetchAnalytics?.(), refetchMonthly?.()]);

      notify.success?.(
        `Saved salary updates for ${pendingUpdates.length} employee${
          pendingUpdates.length === 1 ? "" : "s"
        }!`
      );
    } catch (err) {
      notify.error?.(err?.response?.data?.message || "Failed to update employee salaries.");
    } finally {
      setIsSavingBulk(false);
    }
  };

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);
  const safeTotalPages = Math.max(1, totalPages);

  return (
    <div className="flex flex-col m-0 sm:m-4 space-y-4 min-w-0 pb-3 sm:pb-6">
      <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs min-w-0 space-y-4 sm:space-y-5">
        {/* Mobile-App Style Three-Tab Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-md bg-muted/60 border border-border/50 max-w-md">
          <button
            type="button"
            onClick={() => setActiveTab("payroll")}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "payroll"
                ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Wallet className="size-3.5 text-primary" />
            <span>Payroll</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("monthly")}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "monthly"
                ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="size-3.5 text-primary" />
            <span className="truncate">Monthly Sheet</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "reports"
                ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <BarChart3 className="size-3.5 text-primary" />
            <span>Reports</span>
          </button>
        </div>

        {activeTab === "payroll" && (
          <div className="space-y-4 sm:space-y-5">
        {/* Analytics Overview Cards (2 per row on mobile, 4 on xl) */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3">
          <div className="p-2.5 sm:p-3.5 rounded-md border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Monthly Payroll
              </span>
              <Wallet className="size-3.5 sm:size-4 text-primary shrink-0" />
            </div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
                {formatINR(analytics.currentMonthlyTotal)}
              </span>
              {analytics.monthlyDelta !== 0 && (
                <span
                  className={`text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                    analytics.monthlyDelta > 0
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                      : "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                  }`}
                >
                  {analytics.monthlyDelta > 0 ? "+" : ""}
                  {formatINR(analytics.monthlyDelta)}
                </span>
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
              {analytics.activePaidCount} salaried staff
            </p>
          </div>

          <div className="p-2.5 sm:p-3.5 rounded-md border border-border/70 bg-card space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Annualized
              </span>
              <TrendingUp className="size-3.5 sm:size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            </div>
            <div className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
              {formatCompactINR(analytics.annualizedTotal)}
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
              12-mo projected CTC
            </p>
          </div>

          <div className="p-2.5 sm:p-3.5 rounded-md border border-border/70 bg-card space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Avg Salary / Mo
              </span>
              <Users className="size-3.5 sm:size-4 text-sky-600 dark:text-sky-400 shrink-0" />
            </div>
            <div className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
              {formatINR(analytics.avgMonthly)}
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
              {analytics.headcount} employee{analytics.headcount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="p-2.5 sm:p-3.5 rounded-md border border-border/70 bg-card space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Est. Net Pay
              </span>
              <Landmark className="size-3.5 sm:size-4 text-amber-600 dark:text-amber-400 shrink-0" />
            </div>
            <div className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
              {formatINR(analytics.totalNetPayable)}
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
              PF+PT: {formatINR(analytics.totalStatutoryDeductions)}/mo
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="pt-1">
          <div className="relative w-full sm:max-w-xs min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Search employee, ID, designation..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full h-9 sm:h-8.5 pl-8.5 pr-8 text-xs bg-background border border-border rounded-md placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* Desktop Payroll Table */}
        <div className="hidden md:block border border-border/70 rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-muted/40 border-b border-border/70 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="py-2.5 px-3.5">Employee</th>
                  <th className="py-2.5 px-3">Role & Dept</th>
                  <th className="py-2.5 px-3 w-[220px]">Monthly Gross Pay (₹)</th>
                  <th className="py-2.5 px-3">Est. PF / PT</th>
                  <th className="py-2.5 px-3">Est. Net / Mo</th>
                  <th className="py-2.5 px-3">Expected ({MONTH_NAMES[selectedMonth - 1]?.slice(0, 3)})</th>
                  <th className="py-2.5 px-3">Annual (12m)</th>
                  <th className="py-2.5 px-3.5 text-right">Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={`skeleton-${idx}`} className="animate-pulse">
                      <td colSpan={8} className="py-4 px-3.5">
                        <div className="h-5 bg-muted/50 rounded-md w-full" />
                      </td>
                    </tr>
                  ))
                ) : employees.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-muted-foreground">
                      No employees match your current filter.
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => {
                    const fullName =
                      `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || emp.name || "Employee";
                    const origSalary = Math.round(Number(emp.salary) || 0);
                    const currSalary = getEffectiveSalary(emp);
                    const isModified =
                      Boolean(draftSalaries[emp._id]) && currSalary !== origSalary;
                    const delta = currSalary - origSalary;
                    const { pf, pt, net } = estimateDeductions(currSalary);

                    return (
                      <tr
                        key={emp._id}
                        className={`transition-colors ${
                          isModified
                            ? "bg-emerald-50/40 dark:bg-emerald-950/20"
                            : "hover:bg-muted/20"
                        }`}
                      >
                        <td className="py-2.5 px-3.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PayrollAvatar avatar={emp.avatar} name={fullName} />
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground truncate max-w-[180px]">
                                {fullName}
                              </p>
                              <p className="text-[11px] text-muted-foreground truncate">
                                {emp.employeeId || "—"} · {emp.status || "Active"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-3">
                          <p className="font-medium text-foreground truncate max-w-[160px]">
                            {emp.designation || "—"}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {emp.department || "General"} · {emp.employmentType || "Full-Time"}
                          </p>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <div className="relative flex-1 min-w-[130px]">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground pointer-events-none">
                                ₹
                              </span>
                              <input
                                type="number"
                                min={0}
                                step={500}
                                value={
                                  draftSalaries[emp._id] ? draftSalaries[emp._id].salary : origSalary
                                }
                                onChange={(e) => handleSalaryChange(emp, e.target.value)}
                                className={`w-full h-8 pl-6 pr-2.5 text-xs font-semibold rounded-md border bg-background outline-none transition-all ${
                                  isModified
                                    ? "border-primary ring-2 ring-primary/20 text-primary"
                                    : "border-border focus:border-primary focus:ring-2 focus:ring-primary/20"
                                }`}
                              />
                            </div>
                            {isModified && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md whitespace-nowrap ${
                                  delta > 0
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                                    : "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                                }`}
                              >
                                {delta > 0 ? "+" : ""}
                                {formatINR(delta)}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                          <span>PF {formatINR(pf)}</span>
                          <span className="mx-1">·</span>
                          <span>PT {formatINR(pt)}</span>
                        </td>

                        <td className="py-2.5 px-3 font-semibold text-foreground whitespace-nowrap">
                          {formatINR(net)}
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {(() => {
                            const mRec = monthlyByEmpId[emp._id];
                            if (!mRec) return <span className="text-muted-foreground">—</span>;
                            const expVal = isModified
                              ? Math.max(0, net - (mRec.netLopDays > 0 ? Math.round((currSalary / mRec.totalDaysInMonth) * mRec.netLopDays) : 0))
                              : mRec.expectedSalary;
                            return (
                              <div className="space-y-0.5">
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  {formatINR(expVal)}
                                </span>
                                {mRec.netLopDays > 0 && (
                                  <span className="block text-[10px] text-rose-600 dark:text-rose-400">
                                    -{mRec.netLopDays}d LOP
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>

                        <td className="py-2.5 px-3 text-muted-foreground font-medium whitespace-nowrap">
                          {formatINR(currSalary * 12)}
                        </td>

                        <td className="py-2.5 px-3.5 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setPayslipEmployee({ ...emp, salary: currSalary })}
                            className="h-7.5 px-2.5 text-[11px] font-semibold rounded-md gap-1 cursor-pointer"
                          >
                            <FileText className="size-3 text-primary" />
                            <span>Payslip</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Cards View (< md) */}
        <div className="md:hidden space-y-2.5">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={`m-skel-${idx}`} className="h-28 rounded-md bg-muted/40 animate-pulse" />
            ))
          ) : employees.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground border border-border/60 rounded-md">
              No employees match your current filter.
            </div>
          ) : (
            employees.map((emp) => {
              const fullName =
                `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || emp.name || "Employee";
              const origSalary = Math.round(Number(emp.salary) || 0);
              const currSalary = getEffectiveSalary(emp);
              const isModified = Boolean(draftSalaries[emp._id]) && currSalary !== origSalary;
              const { net } = estimateDeductions(currSalary);

              return (
                <div
                  key={emp._id}
                  className={`p-3 rounded-md border space-y-2.5 ${
                    isModified
                      ? "border-primary bg-emerald-50/40 dark:bg-emerald-950/20"
                      : "border-border/70 bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PayrollAvatar avatar={emp.avatar} name={fullName} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">{fullName}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {emp.employeeId} · {emp.designation} ({emp.department})
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPayslipEmployee({ ...emp, salary: currSalary })}
                      className="h-7 px-2 text-[11px] font-semibold rounded-md gap-1 shrink-0"
                    >
                      <FileText className="size-3 text-primary" />
                      <span>Payslip</span>
                    </Button>
                  </div>

                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-semibold text-muted-foreground block mb-1">
                        Monthly Pay (₹)
                      </span>
                      {(() => {
                        const displayVal = draftSalaries[emp._id]
                          ? draftSalaries[emp._id].salary
                          : origSalary;
                        const inputWidthCh = Math.max(5, String(displayVal ?? "").length) + 4;
                        return (
                          <div className="relative inline-block">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={500}
                              value={displayVal}
                              onChange={(e) => handleSalaryChange(emp, e.target.value)}
                              style={{ width: `${inputWidthCh}ch` }}
                              className="min-w-[88px] max-w-[150px] h-9 pl-6 pr-2 text-xs font-bold font-mono rounded-md border border-border bg-background outline-none focus:border-primary"
                            />
                          </div>
                        );
                      })()}
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-muted-foreground block">Est. Net / Mo</span>
                      <span className="text-xs font-bold text-foreground">{formatINR(net)}</span>
                      {monthlyByEmpId[emp._id] && (
                        <span className="block text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          Exp ({MONTH_NAMES[selectedMonth - 1]?.slice(0, 3)}):{" "}
                          {formatINR(monthlyByEmpId[emp._id].expectedSalary)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Server-Side Pagination Footer */}
        <div className="flex flex-row items-center justify-between gap-2 pt-2.5 border-t border-border/60 text-xs">
          <div className="flex items-center gap-2 sm:gap-3 text-muted-foreground min-w-0">
            <span className="hidden sm:inline text-xs whitespace-nowrap">
              Showing <strong className="text-foreground">{startIndex}</strong>–
              <strong className="text-foreground">{endIndex}</strong> of{" "}
              <strong className="text-foreground">{total}</strong> employees
            </span>

            <div className="flex items-center gap-1.5 sm:border-l sm:border-border/60 sm:pl-3">
              <span className="hidden sm:inline">Rows:</span>
              <Select
                value={String(limit)}
                onValueChange={(val) => {
                  setLimit(Number(val));
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-7 w-[58px] sm:w-[66px] text-xs rounded-md bg-muted/40">
                  <SelectValue>{limit}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {[10, 20, 50].map((size) => (
                    <SelectItem key={size} value={String(size)} className="text-xs">
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage(1)}
              disabled={page <= 1 || isFetching}
              className="hidden sm:inline-flex size-7 rounded-md cursor-pointer"
              title="First page"
            >
              <ChevronsLeft className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isFetching}
              className="size-7 rounded-md cursor-pointer"
              title="Previous page"
            >
              <ChevronLeft className="size-3.5" />
            </Button>

            <span className="sm:hidden inline-flex items-center gap-1 px-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
              <span className="inline-flex h-7 min-w-[28px] px-2 items-center justify-center rounded-md bg-primary text-primary-foreground font-semibold shadow-2xs">
                {page}
              </span>
              {safeTotalPages > 1 && <span>/ {safeTotalPages}</span>}
            </span>

            <span className="hidden sm:inline px-3 text-xs font-medium text-muted-foreground whitespace-nowrap">
              Page <strong className="text-foreground">{page}</strong> of{" "}
              <strong className="text-foreground">{safeTotalPages}</strong>
            </span>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.min(safeTotalPages, p + 1))}
              disabled={page >= safeTotalPages || isFetching}
              className="size-7 rounded-md cursor-pointer"
              title="Next page"
            >
              <ChevronRight className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage(safeTotalPages)}
              disabled={page >= safeTotalPages || isFetching}
              className="hidden sm:inline-flex size-7 rounded-md cursor-pointer"
              title="Last page"
            >
              <ChevronsRight className="size-3.5" />
            </Button>
          </div>
        </div>
          </div>
        )}

        {activeTab === "monthly" && (
          <div className="space-y-4 sm:space-y-5">
            {/* Month / Year Switcher + Refresh */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex items-center bg-muted/40 border border-border/80 rounded-md p-0.5 shadow-2xs">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handlePrevMonth}
                    className="size-7 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Previous Month"
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <Select
                    value={String(selectedMonth)}
                    onValueChange={(v) => setSelectedMonth(Number(v))}
                  >
                    <SelectTrigger className="h-7 border-0 shadow-none px-2 text-xs font-semibold bg-transparent cursor-pointer w-[115px]">
                      <SelectValue>{MONTH_NAMES[selectedMonth - 1]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {MONTH_NAMES.map((mName, idx) => (
                        <SelectItem key={mName} value={String(idx + 1)} className="text-xs">
                          {mName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={String(selectedYear)}
                    onValueChange={(v) => setSelectedYear(Number(v))}
                  >
                    <SelectTrigger className="h-7 border-0 shadow-none px-2 text-xs font-semibold bg-transparent cursor-pointer w-[76px]">
                      <SelectValue>{selectedYear}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {[2025, 2026, 2027].map((yr) => (
                        <SelectItem key={yr} value={String(yr)} className="text-xs">
                          {yr}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleNextMonth}
                    className="size-7 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Next Month"
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetchMonthly()}
                  disabled={isMonthlyFetching}
                  className="h-8 w-8 p-0 rounded-md border-border/60 cursor-pointer"
                  title="Recalculate monthly sheet"
                >
                  <RefreshCw className={`size-3.5 ${isMonthlyFetching ? "animate-spin" : ""}`} />
                </Button>
              </div>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-[11px] font-medium text-blue-700 dark:text-blue-300">
                <ShieldCheck className="size-3.5 shrink-0" />
                <span>Single LOP (1x) per absent · 0.5x per half day · Max 4 leaves/mo auto-adjusted</span>
              </div>
            </div>

            {/* Monthly Summary Cards */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3">
              <div className="p-2.5 sm:p-3.5 rounded-md border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                    Expected Payout
                  </span>
                  <Wallet className="size-3.5 sm:size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>
                <div className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
                  {formatINR(monthlyPayroll?.summary?.totalExpectedSalary || 0)}
                </div>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                  Base: {formatINR(monthlyPayroll?.summary?.totalBasePayroll || 0)}
                </p>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-md border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                    LOP Deductions
                  </span>
                  <AlertCircle className="size-3.5 sm:size-4 text-rose-600 dark:text-rose-400 shrink-0" />
                </div>
                <div className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
                  {formatINR(monthlyPayroll?.summary?.totalLopDeduction || 0)}
                </div>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                  After 4-leave adjustment
                </p>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-md border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                    Adjusted Absents
                  </span>
                  <Check className="size-3.5 sm:size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                </div>
                <div className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
                  {monthlyPayroll?.summary?.totalAdjustedLeaves || 0}d
                </div>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                  Covered by 4-leave cap
                </p>
              </div>

              <div className="p-2.5 sm:p-3.5 rounded-md border border-border/70 bg-card space-y-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                    Month Calendar
                  </span>
                  <CalendarDays className="size-3.5 sm:size-4 text-primary shrink-0" />
                </div>
                <div className="text-base sm:text-xl font-bold text-foreground tracking-tight truncate">
                  {monthlyPayroll?.calendarWorkingDaysCount || 0} Working
                </div>
                <p className="text-[10px] sm:text-[11px] text-muted-foreground truncate">
                  {monthlyPayroll?.totalDaysInMonth || 30} total days in{" "}
                  {MONTH_NAMES[selectedMonth - 1]?.slice(0, 3)}
                </p>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative w-full sm:max-w-xs min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search employee, ID, department..."
                value={monthlySearch}
                onChange={(e) => setMonthlySearch(e.target.value)}
                className="w-full h-9 sm:h-8.5 pl-8.5 pr-8 text-xs bg-background border border-border rounded-md placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              {monthlySearch && (
                <button
                  type="button"
                  onClick={() => setMonthlySearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            {/* Desktop Monthly Attendance & Salary Table */}
            <div className="hidden md:block border border-border/70 rounded-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border/70 text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 px-3.5">Employee</th>
                      <th className="py-2.5 px-3">Present</th>
                      <th className="py-2.5 px-3">Half Day</th>
                      <th className="py-2.5 px-3">Absent</th>
                      <th className="py-2.5 px-3">Adj / LOP</th>
                      <th className="py-2.5 px-3">Base / Ded.</th>
                      <th className="py-2.5 px-3 text-right">Expected</th>
                      <th className="py-2.5 px-3.5 text-right">Payslip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {isMonthlyLoading ? (
                      Array.from({ length: 6 }).map((_, idx) => (
                        <tr key={`m-tab-skel-${idx}`} className="animate-pulse">
                          <td colSpan={8} className="py-3.5 px-3.5">
                            <div className="h-5 bg-muted/50 rounded-md w-full" />
                          </td>
                        </tr>
                      ))
                    ) : filteredMonthlyRecords.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-10 text-center text-muted-foreground">
                          No employees match your current search.
                        </td>
                      </tr>
                    ) : (
                      filteredMonthlyRecords.map((rec) => {
                        const presentRange = formatDayRanges(rec.presentDates);
                        const halfRange = formatDayRanges(rec.halfDayDates);
                        const absentRange = formatDayRanges(rec.absentDates);
                        const statDed = (rec.pf || 0) + (rec.pt || 0);

                        return (
                          <tr
                            key={rec._id}
                            className="hover:bg-muted/20 transition-colors align-middle"
                          >
                            <td className="py-2.5 px-3.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <PayrollAvatar avatar={rec.avatar} name={rec.name} />
                                <div className="min-w-0">
                                  <p className="font-semibold text-foreground truncate max-w-[160px]">
                                    {rec.name}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground truncate">
                                    {rec.employeeId} · {rec.department}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 max-w-[170px]">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                  {rec.fullDaysPresent}d
                                </span>
                                <span className="text-[10.5px] text-muted-foreground tabular-nums">
                                  ({rec.effectivePresentDays}d eff)
                                </span>
                              </div>
                              {presentRange ? (
                                <p
                                  className="text-[10.5px] text-muted-foreground font-mono truncate mt-0.5"
                                  title={`Present days: ${rec.presentDates.join(", ")}`}
                                >
                                  {presentRange}
                                </p>
                              ) : (
                                <p className="text-[10.5px] text-muted-foreground/60 mt-0.5">—</p>
                              )}
                            </td>

                            <td className="py-2.5 px-3 max-w-[120px]">
                              {rec.halfDaysPresent > 0 ? (
                                <>
                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                                    <Clock className="size-3 shrink-0" />
                                    {rec.halfDaysPresent}d
                                  </span>
                                  {halfRange && (
                                    <p
                                      className="text-[10.5px] text-muted-foreground font-mono truncate mt-0.5"
                                      title={`Half days: ${rec.halfDayDates.join(", ")}`}
                                    >
                                      {halfRange}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <span className="text-muted-foreground/60">—</span>
                              )}
                            </td>

                            <td className="py-2.5 px-3 max-w-[160px]">
                              {rec.absentDays > 0 ? (
                                <>
                                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                                    {rec.absentDays}d
                                  </span>
                                  {absentRange && (
                                    <p
                                      className="text-[10.5px] text-muted-foreground font-mono truncate mt-0.5"
                                      title={`Absent days: ${rec.absentDates.join(", ")}`}
                                    >
                                      {absentRange}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <span className="text-muted-foreground/60">0d</span>
                              )}
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                {rec.adjustedFromAbsent > 0 && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300 font-semibold text-[10.5px] tabular-nums">
                                    {rec.adjustedFromAbsent} Adj
                                  </span>
                                )}
                                <span
                                  className={`inline-flex items-center px-1.5 py-0.5 rounded font-semibold text-[10.5px] tabular-nums ${
                                    rec.netLopDays > 0
                                      ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20"
                                      : "bg-muted/70 text-muted-foreground"
                                  }`}
                                >
                                  {rec.netLopDays} LOP
                                </span>
                              </div>
                            </td>

                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <p className="font-medium text-foreground tabular-nums">
                                {formatINR(rec.monthlySalary)}
                              </p>
                              {(statDed > 0 || rec.lopAmount > 0) && (
                                <p className="text-[10.5px] text-muted-foreground tabular-nums mt-0.5">
                                  {statDed > 0 ? `PF+PT ${formatINR(statDed)}` : ""}
                                  {statDed > 0 && rec.lopAmount > 0 ? " · " : ""}
                                  {rec.lopAmount > 0 ? (
                                    <span className="text-rose-600 dark:text-rose-400">
                                      LOP -{formatINR(rec.lopAmount)}
                                    </span>
                                  ) : null}
                                </p>
                              )}
                            </td>

                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatINR(rec.expectedSalary)}
                              </span>
                            </td>

                            <td className="py-2.5 px-3.5 text-right">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setPayslipEmployee({
                                    ...rec,
                                    salary: rec.monthlySalary,
                                  })
                                }
                                className="h-7.5 px-2.5 text-[11px] font-semibold rounded-md gap-1 cursor-pointer"
                              >
                                <FileText className="size-3 text-primary" />
                                <span>Payslip</span>
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards View (< md) */}
            <div className="md:hidden space-y-2.5">
              {isMonthlyLoading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <div key={`m-mon-skel-${idx}`} className="h-36 rounded-md bg-muted/40 animate-pulse" />
                ))
              ) : filteredMonthlyRecords.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground border border-border/60 rounded-md">
                  No employees match your current search.
                </div>
              ) : (
                filteredMonthlyRecords.map((rec) => (
                  <div
                    key={rec._id}
                    className="p-3.5 rounded-md border border-border/70 bg-card space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PayrollAvatar avatar={rec.avatar} name={rec.name} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">{rec.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {rec.employeeId} · {rec.department}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-muted-foreground block">Expected</span>
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {formatINR(rec.expectedSalary)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="p-1.5 rounded bg-emerald-500/10 border border-emerald-500/20">
                        <span className="text-[10px] text-muted-foreground block">Present</span>
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          {rec.fullDaysPresent}d
                        </span>
                      </div>
                      <div className="p-1.5 rounded bg-amber-500/10 border border-amber-500/20">
                        <span className="text-[10px] text-muted-foreground block">Half Day</span>
                        <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                          {rec.halfDaysPresent}d
                        </span>
                      </div>
                      <div className="p-1.5 rounded bg-rose-500/10 border border-rose-500/20">
                        <span className="text-[10px] text-muted-foreground block">
                          Absent / LOP
                        </span>
                        <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                          {rec.absentDays} / {rec.netLopDays}d
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] bg-muted/30 p-2 rounded-md border border-border/40 space-y-1">
                      <p className="text-muted-foreground font-mono break-words">
                        <strong className="text-foreground font-sans">Present:</strong>{" "}
                        {rec.presentDates?.length > 0 ? formatDayRanges(rec.presentDates) : "None"}
                      </p>
                      {rec.halfDayDates?.length > 0 && (
                        <p className="text-muted-foreground font-mono break-words">
                          <strong className="text-foreground font-sans">Half days:</strong>{" "}
                          {formatDayRanges(rec.halfDayDates)}
                        </p>
                      )}
                      {rec.adjustedFromAbsent > 0 && (
                        <p className="text-blue-600 dark:text-blue-400 font-medium">
                          Auto-adjusted {rec.adjustedFromAbsent}d under 4-leave monthly cap
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-border/40">
                      <span className="text-muted-foreground">
                        Base {formatINR(rec.monthlySalary)}
                        {rec.lopAmount > 0 ? ` · LOP -${formatINR(rec.lopAmount)}` : ""}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setPayslipEmployee({ ...rec, salary: rec.monthlySalary })
                        }
                        className="h-7 px-2 text-[11px] font-semibold rounded-md gap-1 cursor-pointer"
                      >
                        <FileText className="size-3 text-primary" />
                        <span>Payslip</span>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "reports" && (
          <div className="space-y-4">
            {/* Top Spender Highlight */}
            {analytics.topDepartments.length > 0 && (
              <div className="p-3.5 sm:p-4 rounded-md border border-primary/25 bg-primary/[0.04] flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Highest Expense
                  </span>
                  <p className="text-base sm:text-lg font-bold text-foreground truncate">
                    {analytics.topDepartments[0].name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {analytics.topDepartments[0].count || 0} staff · Avg{" "}
                    {formatINR(analytics.topDepartments[0].avg || 0)}/mo
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg sm:text-2xl font-bold text-primary">
                    {formatCompactINR(analytics.topDepartments[0].total)}
                  </div>
                  <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-bold">
                    {analytics.topDepartments[0].share}% of total
                  </span>
                </div>
              </div>
            )}

            {/* Department Expense Graph */}
            <div className="p-3.5 sm:p-4 rounded-md border border-border/70 bg-card space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-foreground">
                  Expense by Department
                </h3>
                <span className="text-xs font-semibold text-muted-foreground font-mono">
                  Total: {formatCompactINR(analytics.currentMonthlyTotal)}/mo
                </span>
              </div>

              {analytics.topDepartments.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  No department salary data yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {analytics.topDepartments.map((dept, idx) => {
                    const maxTotal = analytics.topDepartments[0]?.total || 0;
                    const barWidth =
                      maxTotal > 0 ? Math.max(4, Math.round((dept.total / maxTotal) * 100)) : 0;

                    return (
                      <button
                        key={dept.name}
                        type="button"
                        onClick={() => {
                          setDepartmentFilter(dept.name);
                          setPage(1);
                          setActiveTab("payroll");
                        }}
                        className="w-full text-left space-y-1.5 group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                              {dept.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground shrink-0">
                              ({dept.count || 0})
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono">
                            <span className="font-bold text-foreground">
                              {formatINR(dept.total)}
                            </span>
                            <span className="text-[11px] text-muted-foreground w-9 text-right">
                              {dept.share}%
                            </span>
                          </div>
                        </div>

                        <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              idx === 0 ? "bg-primary" : "bg-primary/55"
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pay & Deductions Ratio Graph */}
            <div className="p-3.5 sm:p-4 rounded-md border border-border/70 bg-card space-y-3">
              <h3 className="text-xs sm:text-sm font-bold text-foreground">
                Monthly Payout Split
              </h3>

              {(() => {
                const totalPay = Math.max(1, analytics.currentMonthlyTotal);
                const netPct =
                  analytics.currentMonthlyTotal > 0
                    ? Math.round((analytics.totalNetPayable / totalPay) * 100)
                    : 0;
                const dedPct = analytics.currentMonthlyTotal > 0 ? Math.max(0, 100 - netPct) : 0;

                return (
                  <>
                    <div className="h-3 w-full rounded-full bg-muted overflow-hidden flex">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${netPct}%` }}
                      />
                      <div
                        className="h-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${dedPct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="p-2.5 rounded-md bg-muted/40 border border-border/50">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground">
                          <span className="size-2 rounded-full bg-primary shrink-0" />
                          <span>Net Pay</span>
                        </div>
                        <p className="text-sm font-bold text-foreground mt-0.5 font-mono">
                          {formatCompactINR(analytics.totalNetPayable)}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-md bg-muted/40 border border-border/50">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground">
                          <span className="size-2 rounded-full bg-amber-400 shrink-0" />
                          <span>PF + PT</span>
                        </div>
                        <p className="text-sm font-bold text-foreground mt-0.5 font-mono">
                          {formatCompactINR(analytics.totalStatutoryDeductions)}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-md bg-muted/40 border border-border/50">
                        <div className="text-[10.5px] font-semibold text-muted-foreground">
                          Annual CTC
                        </div>
                        <p className="text-sm font-bold text-foreground mt-0.5 font-mono">
                          {formatCompactINR(analytics.annualizedTotal)}
                        </p>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* Floating Bulk Save Bar */}
      {pendingUpdates.length > 0 && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:w-auto z-40 bg-card/95 border border-primary/40 shadow-2xl p-2.5 sm:px-4 sm:py-2.5 rounded-md flex items-center justify-between gap-3 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="size-4 text-primary shrink-0" />
            <span className="text-xs font-semibold text-foreground truncate">
              {pendingUpdates.length} pay update{pendingUpdates.length === 1 ? "" : "s"} (
              {analytics.monthlyDelta >= 0 ? "+" : ""}
              {formatINR(analytics.monthlyDelta)}/mo)
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDiscardAll}
              disabled={isSavingBulk}
              className="h-8 px-2.5 text-xs rounded-md cursor-pointer"
            >
              Discard
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveBulk}
              disabled={isSavingBulk}
              className="h-8 px-3 text-xs font-bold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer gap-1.5"
            >
              {isSavingBulk ? <RefreshCw className="size-3 animate-spin" /> : <Save className="size-3" />}
              <span>Save Updates</span>
            </Button>
          </div>
        </div>
      )}

      {/* Dynamic Payslip Modal */}
      <PayslipModal
        isOpen={Boolean(payslipEmployee)}
        onClose={() => setPayslipEmployee(null)}
        employee={payslipEmployee}
      />
    </div>
  );
}
