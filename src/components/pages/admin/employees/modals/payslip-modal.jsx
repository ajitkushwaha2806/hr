"use client";

import React, { useState, useMemo, useCallback } from "react";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import {
  X,
  Download,
  Mail,
  Loader2,
  Calendar,
  Building2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import useNotification from "@/store/hooks/useNotification";
import { AttendanceService } from "@/services/frontend/attendance";
import { numberToWords } from "@/components/common/payslip/payslip-pdf";
import { computePayslipBreakdown } from "@/lib/payroll/salary-structure";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function formatJoiningDate(raw) {
  if (!raw) return "—";
  try {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return String(raw);
  }
}

function buildPayrollFromDb(
  monthlySalary,
  monthName,
  year,
  attendanceStats = null,
  totalDaysOverride = null,
  salaryStructure = null
) {
  const S = Math.max(0, Number(monthlySalary) || 0);
  const monthIdx = MONTH_NAMES.indexOf(monthName);
  const totalDays = Number(totalDaysOverride) || (monthIdx >= 0 ? getDaysInMonth(year, monthIdx) : 30);

  const paidLeaves = Number(attendanceStats?.casualLeaves?.totalDays || 0);
  const lopDays =
    attendanceStats?.adjustedLopDays != null
      ? Number(attendanceStats.adjustedLopDays)
      : Number(attendanceStats?.totalPayLossDays || 0);
  const unusedAllowedLeaves = Number(attendanceStats?.unusedAllowedLeaves || 0);
  const payForUnusedLeaves = Boolean(attendanceStats?.payForUnusedLeaves);
  const workedDays = Math.max(0, totalDays - lopDays);

  const breakdown = computePayslipBreakdown(S, salaryStructure, lopDays, totalDays);

  const unusedLeaveBonus =
    payForUnusedLeaves && unusedAllowedLeaves > 0 && S > 0 && totalDays > 0
      ? Math.round((S / totalDays) * unusedAllowedLeaves)
      : 0;

  const earningsItems = [...breakdown.earningsItems];
  if (unusedLeaveBonus > 0) {
    earningsItems.push({
      label: `Unused Leave Pay (${unusedAllowedLeaves}d)`,
      amount: unusedLeaveBonus,
    });
  }

  const grossEarnings = breakdown.grossEarnings + unusedLeaveBonus;
  const netSalary = Math.max(0, grossEarnings - breakdown.totalDeductions);

  return {
    month: monthName,
    year,
    payPeriod: `${monthName} ${year}`,
    paymentDate: `${totalDays} ${monthName.slice(0, 3)} ${year}`,
    totalDays,
    workedDays,
    paidLeaves,
    lopDays,
    earningsItems,
    deductionItems: breakdown.deductionItems,
    basicSalary: breakdown.basicSalary,
    hra: breakdown.hra,
    specialAllowance: breakdown.specialAllowance,
    otherAllowance: 0,
    bonus: unusedLeaveBonus,
    grossEarnings,
    pf: breakdown.pf,
    pt: breakdown.pt,
    tds: breakdown.tds,
    lopAmount: breakdown.lopAmount,
    otherDeductions: 0,
    totalDeductions: breakdown.totalDeductions,
    netSalary,
    netInWords: numberToWords(netSalary),
  };
}

function PayslipModalInner({ onClose, employee, company }) {
  const notification = useNotification();

  const currentDate = new Date();
  const currentMonthIdx = currentDate.getMonth(); // 0..11
  const currentYearNum = currentDate.getFullYear();

  // Only completed past months are unlocked (unlocks on the 1st of the next month)
  const lastCompletedDate = new Date(currentYearNum, currentMonthIdx - 1, 1);
  const defaultMonthName = MONTH_NAMES[lastCompletedDate.getMonth()];
  const defaultYearNum = lastCompletedDate.getFullYear();

  const [selectedMonth, setSelectedMonth] = useState(defaultMonthName);
  const [selectedYear, setSelectedYear] = useState(defaultYearNum);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const isMonthUnlocked = useCallback(
    (y, mIdx) => Number(y) * 12 + Number(mIdx) < currentYearNum * 12 + currentMonthIdx,
    [currentYearNum, currentMonthIdx]
  );

  const selectedMonthIdx = MONTH_NAMES.indexOf(selectedMonth);
  const isPeriodUnlocked = selectedMonthIdx >= 0 && isMonthUnlocked(selectedYear, selectedMonthIdx);

  const empIdForQuery = employee?._id || employee?.employeeId;
  const selectedMonthNum = selectedMonthIdx + 1;

  // Fetch attendance & leave stats from DB whenever selected period changes
  const {
    data: periodAttendance,
    isFetching: isSyncingPeriod,
    refetch: refetchPeriodStats,
  } = useQuery({
    queryKey: ["payslip-attendance", empIdForQuery, selectedYear, selectedMonthNum],
    enabled: Boolean(empIdForQuery && selectedMonthNum > 0),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      try {
        const res = await axios.get(
          `/api/employees/${empIdForQuery}/attendance?year=${selectedYear}&month=${selectedMonthNum}`
        );
        const payload = res?.data?.data || res?.data || {};
        if (Number(payload.year) === Number(selectedYear) && Number(payload.month) === Number(selectedMonthNum)) {
          return {
            stats: payload.stats || null,
            totalDaysInMonth: payload.totalDaysInMonth || null,
          };
        }
      } catch {
        // Fallback to standard calendar days if attendance isn't recorded for that period
      }
      return { stats: null, totalDaysInMonth: null };
    },
  });

  const attendanceStats = periodAttendance?.stats || null;
  const totalDaysFromApi = periodAttendance?.totalDaysInMonth || null;

  // Build normalized Employee object directly from DB
  const employeeData = useMemo(() => {
    const bank = employee?.bankDetails || {};
    const docs = employee?.documents || {};
    return {
      name: `${employee?.firstName || ""} ${employee?.lastName || ""}`.trim() || employee?.name || "Employee",
      employeeId: employee?.employeeId || "—",
      email: employee?.email || "",
      phone: employee?.phone || "",
      designation: employee?.designation || "Employee",
      department: employee?.department || "General",
      joiningDate: formatJoiningDate(employee?.joiningDate || employee?.dateOfJoining),
      bankName: bank.bankName || employee?.bankName || "—",
      accountNumber: bank.accountNumber || employee?.accountNumber || "—",
      ifscCode: bank.ifscCode || employee?.ifscCode || "—",
      panNumber: docs?.pan?.number || employee?.panNumber || "—",
      uanNumber: employee?.uanNumber || "—",
      monthlySalary: Number(employee?.salary) || 0,
    };
  }, [employee]);

  // Build normalized Company object directly from DB
  const companyData = useMemo(
    () => ({
      name: company?.companyName || company?.name || "HrBook.in",
      address: company?.companyAddress || company?.address || "",
      phone: company?.companyPhone || company?.phone || "",
      website: company?.companyWebsite || company?.website || "",
      logo: company?.companyLogo || company?.logo || "/assets/icons/hrbook-logo.png",
      signatoryName: company?.companyRepresentative || company?.representative || "Authorized Signatory",
      signatoryDesignation: company?.companyDesignation || company?.designation || "Director / Founder",
      signatureImage: company?.signatureImage || "",
      stampImage: company?.companyStamp || "",
      companyPan: company?.companyPan || "",
      companyTan: company?.companyTan || "",
      pfCode: company?.pfCode || "",
      esicCode: company?.esicCode || "",
      taxId: company?.taxId || "",
      cin: company?.cin || "",
      disbursingBankName: company?.disbursingBankName || "",
    }),
    [company]
  );

  // Compute monthly payroll breakdown dynamically from DB salary + DB attendance stats + Org salary structure
  const payrollData = useMemo(
    () =>
      buildPayrollFromDb(
        employeeData.monthlySalary,
        selectedMonth,
        selectedYear,
        attendanceStats,
        totalDaysFromApi,
        company?.salaryStructure
      ),
    [
      employeeData.monthlySalary,
      selectedMonth,
      selectedYear,
      attendanceStats,
      totalDaysFromApi,
      company?.salaryStructure,
    ]
  );

  const pdfProps = useMemo(
    () => ({
      employee: employeeData,
      company: companyData,
      payroll: payrollData,
    }),
    [employeeData, companyData, payrollData]
  );

  // Dual-pipeline PDF generation (server-first, client fallback)
  const generatePdfBlob = useCallback(async () => {
    try {
      const res = await axios.post("/api/admin/payslip/download", pdfProps, {
        responseType: "blob",
      });
      if (res.data && res.data.size > 0) {
        if (res.data.type === "application/json") {
          const text = await res.data.text();
          const json = JSON.parse(text);
          throw new Error(json.message || "Failed to generate Payslip on server");
        }
        return res.data;
      }
    } catch (serverErr) {
      console.warn("Server-side Payslip render failed, trying client-side render:", serverErr);
    }

    const { pdf } = await import("@react-pdf/renderer");
    const { default: PayslipPDF } = await import("@/components/common/payslip/payslip-pdf");
    const doc = React.createElement(PayslipPDF, pdfProps);
    return await pdf(doc).toBlob();
  }, [pdfProps]);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      const blob = await generatePdfBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const cleanName = (employeeData.name || "Employee").replace(/[^a-zA-Z0-9_-]/g, "_");
      link.download = `${cleanName}_Payslip_${payrollData.month}_${payrollData.year}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      notification?.success?.("Payslip PDF downloaded successfully!");
    } catch (err) {
      console.error("Payslip PDF download error:", err);
      notification?.error?.("Failed to generate PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!employeeData.email) {
      notification?.error?.("Employee email address is missing in database records.");
      return;
    }

    try {
      setIsSendingEmail(true);
      let base64Data = null;
      try {
        const blob = await generatePdfBlob();
        const reader = new FileReader();
        base64Data = await new Promise((resolve, reject) => {
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch (blobErr) {
        console.warn("Pre-render base64 failed, server will generate PDF:", blobErr);
      }

      await axios.post("/api/admin/payslip/send", {
        to: employeeData.email,
        employee: employeeData,
        company: companyData,
        payroll: payrollData,
        pdfBase64: base64Data,
        message: `Please find attached your official payslip for ${payrollData.payPeriod}.`,
      });

      notification?.success?.(`Payslip emailed directly to ${employeeData.email}!`);
      onClose();
    } catch (err) {
      console.error("Payslip Email send error:", err);
      notification?.error?.(err?.response?.data?.message || "Failed to send payslip email.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  const yearsList =
    currentMonthIdx > 0 ? [currentYearNum - 1, currentYearNum] : [currentYearNum - 1];

  const handleYearChange = (val) => {
    const newYear = Number(val);
    setSelectedYear(newYear);
    if (!isMonthUnlocked(newYear, selectedMonthIdx)) {
      const latestAllowedIdx =
        newYear === currentYearNum ? Math.max(0, currentMonthIdx - 1) : 11;
      setSelectedMonth(MONTH_NAMES[latestAllowedIdx]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4 overflow-hidden">
      <div className="relative w-full max-w-3xl bg-background border-0 sm:border sm:border-border/80 rounded-none sm:rounded-md shadow-2xl flex flex-col h-[100dvh] sm:h-auto sm:max-h-[94vh] overflow-hidden my-auto pt-safe pb-safe sm:pt-0 sm:pb-0">
        {/* Single Compact Top Control Bar */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b border-border/70 bg-muted/20 shrink-0 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground shrink-0">
              <Calendar className="size-3.5 text-primary shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">Pay Period:</span>
            </div>

            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="h-8 w-auto min-w-0 px-2.5 text-xs font-medium bg-background rounded-md whitespace-nowrap">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="w-fit min-w-0">
                {MONTH_NAMES.map((m, idx) => {
                  const unlocked = isMonthUnlocked(selectedYear, idx);
                  return (
                    <SelectItem
                      key={m}
                      value={m}
                      disabled={!unlocked}
                      className="text-xs whitespace-nowrap"
                    >
                      {m}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            <Select value={String(selectedYear)} onValueChange={handleYearChange}>
              <SelectTrigger className="h-8 w-auto min-w-0 px-2.5 text-xs font-medium bg-background rounded-md whitespace-nowrap">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="w-fit min-w-0">
                {yearsList.map((y) => (
                  <SelectItem key={y} value={String(y)} className="text-xs whitespace-nowrap">
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            {isSyncingPeriod ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-primary font-medium">
                <Loader2 className="size-3 animate-spin" />
                Syncing...
              </span>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => refetchPeriodStats()}
                className="h-8 px-2.5 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
                title="Refresh attendance & salary data"
              >
                <RefreshCw className="size-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="size-8 rounded-md text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
              title="Close"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Full-Width Live Payslip Document Preview */}
        <div className="flex-1 min-h-0 bg-zinc-100 dark:bg-zinc-950/80 p-2 sm:p-5 overflow-y-auto overscroll-contain touch-pan-y">
          <div className="relative w-full max-w-[650px] mx-auto bg-white text-zinc-900 rounded-md shadow-lg border border-zinc-200 overflow-hidden flex flex-col text-[11px] leading-relaxed font-sans">
            {isSyncingPeriod && (
              <div className="absolute inset-0 z-20 bg-white/80 backdrop-blur-[1.5px] flex flex-col items-center justify-center gap-2.5 p-6">
                <div className="size-10 rounded-full bg-[#ec694b]/10 border border-[#ec694b]/20 flex items-center justify-center">
                  <Loader2 className="size-5 animate-spin text-[#ec694b]" />
                </div>
                <div className="text-center space-y-0.5">
                  <p className="text-xs font-bold text-slate-900">
                    Calculating Salary &amp; Attendance...
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Syncing {selectedMonth} {selectedYear} records
                  </p>
                </div>
              </div>
            )}
            {/* Top Accent Strip */}
            <div className="h-1.5 w-full bg-[#ec694b]" />

            <div className="p-3 sm:p-5 space-y-3">
              {/* Company Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    {companyData.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={companyData.logo}
                        alt="Logo"
                        className="size-10 sm:size-11 rounded-md object-contain border border-zinc-200 shrink-0"
                      />
                    ) : (
                      <div className="size-10 sm:size-11 rounded-md bg-[#ec694b] text-white flex items-center justify-center font-bold text-base shrink-0">
                        {companyData.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-xs sm:text-sm tracking-wide uppercase text-slate-900 leading-tight break-words">
                        {companyData.name}
                      </h4>
                      <span className="text-[9.5px] sm:text-[10px] font-bold tracking-widest text-[#ec694b] uppercase">
                        SALARY SLIP
                      </span>
                    </div>
                  </div>

                  <div className="sm:hidden shrink-0 px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded-md text-[10px] font-bold text-[#ec694b]">
                    {payrollData.payPeriod}
                  </div>
                </div>

                <div className="sm:text-right text-[9.5px] sm:text-[10px] text-slate-500 leading-snug space-y-0.5 sm:max-w-[230px]">
                  {companyData.address && <p>{companyData.address}</p>}
                  <div className="flex flex-wrap sm:justify-end gap-x-2">
                    {companyData.phone && <p>{companyData.phone}</p>}
                    {companyData.website && <p className="text-[#ec694b] font-medium">{companyData.website}</p>}
                  </div>
                  {(companyData.companyPan || companyData.taxId) && (
                    <p>
                      {companyData.companyPan ? `PAN: ${companyData.companyPan}` : ""}
                      {companyData.companyPan && companyData.taxId ? " · " : ""}
                      {companyData.taxId ? `GST: ${companyData.taxId}` : ""}
                    </p>
                  )}
                  {(companyData.pfCode || companyData.esicCode) && (
                    <p>
                      {companyData.pfCode ? `PF: ${companyData.pfCode}` : ""}
                      {companyData.pfCode && companyData.esicCode ? " · " : ""}
                      {companyData.esicCode ? `ESIC: ${companyData.esicCode}` : ""}
                    </p>
                  )}
                  <div className="hidden sm:inline-block mt-1 px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded-md text-[10px] font-bold text-[#ec694b]">
                    {payrollData.payPeriod}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200" />

              {/* Employee & Pay Metadata Grid (Always 2-column, single-row truncated cells) */}
              <div className="border border-slate-200 rounded-md bg-slate-50/40 grid grid-cols-2 text-[10px] sm:text-[10.5px]">
                <div className="p-2 border-b border-r border-slate-200 flex items-center gap-1 min-w-0" title={employeeData.name}>
                  <span className="text-slate-500 shrink-0">Name:</span>
                  <span className="font-semibold text-slate-900 truncate">{employeeData.name}</span>
                </div>
                <div className="p-2 border-b border-slate-200 flex items-center gap-1 min-w-0" title={employeeData.employeeId}>
                  <span className="text-slate-500 shrink-0">Emp ID:</span>
                  <span className="font-semibold text-slate-900 truncate">{employeeData.employeeId}</span>
                </div>
                <div className="p-2 border-b border-r border-slate-200 flex items-center gap-1 min-w-0" title={employeeData.designation}>
                  <span className="text-slate-500 shrink-0">Role:</span>
                  <span className="font-semibold text-slate-900 truncate">{employeeData.designation}</span>
                </div>
                <div className="p-2 border-b border-slate-200 flex items-center gap-1 min-w-0" title={employeeData.department}>
                  <span className="text-slate-500 shrink-0">Dept:</span>
                  <span className="font-semibold text-slate-900 truncate">{employeeData.department}</span>
                </div>
                <div className="p-2 border-b border-r border-slate-200 flex items-center gap-1 min-w-0" title={employeeData.joiningDate}>
                  <span className="text-slate-500 shrink-0">Joined:</span>
                  <span className="font-semibold text-slate-900 truncate">{employeeData.joiningDate}</span>
                </div>
                <div className="p-2 border-b border-slate-200 flex items-center gap-1 min-w-0" title={payrollData.paymentDate}>
                  <span className="text-slate-500 shrink-0">Pay Date:</span>
                  <span className="font-semibold text-slate-900 truncate">{payrollData.paymentDate}</span>
                </div>
                <div className="p-2 border-b border-r border-slate-200 flex items-center gap-1 min-w-0" title={`${employeeData.bankName} (${employeeData.accountNumber})`}>
                  <span className="text-slate-500 shrink-0">Bank:</span>
                  <span className="font-semibold text-slate-900 truncate">
                    {employeeData.bankName} ({employeeData.accountNumber})
                  </span>
                </div>
                <div className="p-2 border-b border-slate-200 flex items-center gap-1 min-w-0" title={`${employeeData.ifscCode}${employeeData.panNumber !== "—" ? ` · ${employeeData.panNumber}` : ""}`}>
                  <span className="text-slate-500 shrink-0">IFSC/PAN:</span>
                  <span className="font-semibold text-slate-900 truncate">
                    {employeeData.ifscCode}
                    {employeeData.panNumber !== "—" ? ` · ${employeeData.panNumber}` : ""}
                  </span>
                </div>
                <div className="p-2 col-span-2 flex items-center justify-between gap-2 bg-white/60 min-w-0">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-slate-500 shrink-0">Pay Days:</span>
                    <span className="font-semibold text-slate-900 truncate">
                      {payrollData.totalDays} Total / {payrollData.workedDays} Paid ({payrollData.lopDays} LOP
                      {payrollData.paidLeaves > 0 ? `, ${payrollData.paidLeaves} Paid Leave` : ""})
                    </span>
                  </div>
                  {companyData.disbursingBankName && (
                    <div className="hidden sm:flex items-center gap-1 shrink-0">
                      <span className="text-slate-500">Via:</span>
                      <span className="font-semibold text-slate-900">{companyData.disbursingBankName}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Earnings & Deductions Tables */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-[10.5px] tabular-nums">
                {/* Earnings */}
                <div className="border border-slate-200 rounded-md overflow-hidden flex flex-col">
                  <div className="bg-slate-100 px-2.5 py-1.5 font-bold uppercase text-slate-800 flex justify-between border-b border-slate-200">
                    <span>Earnings</span>
                    <span>Amount (₹)</span>
                  </div>
                  <div className="divide-y divide-slate-100 flex-1">
                    {payrollData.earningsItems.map((item, idx) => (
                      <div key={`${item.label}-${idx}`} className="flex justify-between px-2.5 py-1.5 text-slate-700">
                        <span>{item.label}</span>
                        <span>₹ {Number(item.amount).toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-slate-50 px-2.5 py-1.5 font-bold border-t border-slate-200 flex justify-between text-slate-900">
                    <span>Gross Earnings</span>
                    <span>₹ {payrollData.grossEarnings.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                {/* Deductions */}
                <div className="border border-slate-200 rounded-md overflow-hidden flex flex-col">
                  <div className="bg-slate-100 px-2.5 py-1.5 font-bold uppercase text-slate-800 flex justify-between border-b border-slate-200">
                    <span>Deductions</span>
                    <span>Amount (₹)</span>
                  </div>
                  <div className="divide-y divide-slate-100 flex-1">
                    {payrollData.deductionItems.length === 0 ? (
                      <div className="flex justify-between px-2.5 py-1.5 text-slate-500">
                        <span>No Deductions</span>
                        <span>₹ 0</span>
                      </div>
                    ) : (
                      payrollData.deductionItems.map((item, idx) => (
                        <div
                          key={`${item.label}-${idx}`}
                          className={`flex justify-between px-2.5 py-1.5 ${
                            item.isLop ? "text-rose-600 font-medium" : "text-slate-700"
                          }`}
                        >
                          <span>{item.label}</span>
                          <span>₹ {Number(item.amount).toLocaleString("en-IN")}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="bg-slate-50 px-2.5 py-1.5 font-bold border-t border-slate-200 flex justify-between text-slate-900">
                    <span>Total Deductions</span>
                    <span>₹ {payrollData.totalDeductions.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              {/* Net Pay Banner */}
              <div className="p-3 bg-emerald-50/90 border border-emerald-200 rounded-md flex items-center justify-between gap-3 tabular-nums">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#ec694b] block">
                    Net Salary Disbursed
                  </span>
                  <span className="text-[9.5px] text-slate-600 italic block">
                    {payrollData.netInWords}
                  </span>
                </div>
                <span className="font-bold text-base sm:text-lg text-[#ec694b] shrink-0">
                  ₹ {payrollData.netSalary.toLocaleString("en-IN")}
                </span>
              </div>

              {/* Signatory & Stamp Row */}
              <div className="flex justify-between items-end pt-2 text-[9.5px] text-slate-500 gap-3">
                <div className="max-w-[60%]">
                  <p>• Auto-generated from live organization & attendance records.</p>
                  <p>• Strictly confidential to the recipient employee.</p>
                </div>
                <div className="flex items-end gap-2.5 shrink-0">
                  {companyData.stampImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={companyData.stampImage}
                      alt="Company Stamp"
                      className="size-10 object-contain opacity-90"
                    />
                  )}
                  <div className="text-right">
                    {companyData.signatureImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={companyData.signatureImage}
                        alt="Signature"
                        className="h-7 w-20 object-contain ml-auto mb-0.5"
                      />
                    )}
                    <p className="font-semibold text-slate-800">{companyData.signatoryName}</p>
                    <p>{companyData.signatoryDesignation}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Accent Strip */}
            <div className="h-1.5 w-full bg-[#ec694b]" />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3.5 sm:px-5 py-3 border-t border-border/80 bg-muted/20 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <Building2 className="size-3.5 text-primary shrink-0" />
            <span className="truncate">Auto-populated from DB ({employeeData.email || "No email"})</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-8.5 text-xs font-semibold px-3 rounded-md cursor-pointer"
            >
              Close
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              disabled={isDownloading || isSyncingPeriod || !isPeriodUnlocked}
              className="flex-1 sm:flex-initial h-8.5 text-xs font-semibold gap-1.5 px-3 rounded-md cursor-pointer border-border hover:bg-muted"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Download className="size-3.5" />
                  <span>Download PDF</span>
                </>
              )}
            </Button>

            <Button
              size="sm"
              onClick={handleSendEmail}
              disabled={isSendingEmail || isSyncingPeriod || !employeeData.email || !isPeriodUnlocked}
              className="flex-1 sm:flex-initial h-8.5 text-xs font-semibold gap-1.5 px-3 rounded-md cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isSendingEmail ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Mail className="size-3.5" />
                  <span>Send on Email</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PayslipModal({ isOpen, onClose, employee }) {
  const empId = employee?._id || employee?.employeeId;

  const { data: dbRecords, isLoading: isLoadingDb } = useQuery({
    queryKey: ["payslip-modal-db", empId],
    enabled: Boolean(isOpen && employee),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const [companyData, freshEmployee] = await Promise.all([
        AttendanceService.getOfficeLocation()
          .then((res) => res?.data || res || {})
          .catch(() => ({})),
        empId
          ? axios
              .get(`/api/employees/${empId}`)
              .then((res) => res?.data?.data || res?.data || null)
              .catch(() => null)
          : Promise.resolve(null),
      ]);
      return { company: companyData, freshEmployee };
    },
  });

  if (!isOpen || !employee) return null;

  if (isLoadingDb) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
        <div className="bg-background border border-border rounded-xl p-6 shadow-2xl flex items-center gap-3">
          <Loader2 className="size-5 animate-spin text-primary" />
          <span className="text-sm font-medium">Loading live employee & company records...</span>
        </div>
      </div>
    );
  }

  const company = dbRecords?.company || {};
  const resolvedEmployee = dbRecords?.freshEmployee || employee;

  return (
    <PayslipModalInner
      key={`${resolvedEmployee._id || resolvedEmployee.email || "payslip"}_${company?.companyName || "comp"}`}
      onClose={onClose}
      employee={resolvedEmployee}
      company={company}
    />
  );
}
