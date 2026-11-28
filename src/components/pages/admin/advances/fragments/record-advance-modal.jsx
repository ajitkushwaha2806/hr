"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Banknote, IndianRupee, CalendarClock, Loader2, BadgeCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { EmployeeService } from "@/services/frontend/employee";

const PRESET_AMOUNTS = [2000, 5000, 10000, 20000];
const TENURE_OPTIONS = [1, 2, 3, 6];

export default function RecordAdvanceModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}) {
  const [employeeId, setEmployeeId] = useState("");
  const [amount, setAmount] = useState("5000");
  const [repaymentMonths, setRepaymentMonths] = useState(1);
  const [status, setStatus] = useState("DISBURSED");
  const [disbursementRef, setDisbursementRef] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const { data: employeesRes, isLoading: isLoadingEmployees } = useQuery({
    queryKey: ["employees-for-advance"],
    queryFn: () => EmployeeService.getEmployees({ limit: 500 }),
    enabled: isOpen,
    staleTime: 1000 * 60 * 5,
  });

  const employees = useMemo(() => {
    const raw = employeesRes?.data?.employees || employeesRes?.employees || employeesRes?.data || [];
    return Array.isArray(raw) ? raw : [];
  }, [employeesRes]);

  const selectedEmployeeLabel = useMemo(() => {
    if (!employeeId) return "";
    const emp = employees.find((e) => String(e._id || e.id) === employeeId);
    if (!emp) return "";
    const name = emp.name || `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || emp.email;
    const empCode = emp.employeeId ? ` (${emp.employeeId})` : "";
    const dept = emp.department ? ` · ${emp.department}` : "";
    return `${name}${empCode}${dept}`;
  }, [employeeId, employees]);

  const numericAmount = Number(amount) || 0;
  const monthlyEmi = useMemo(() => {
    if (!numericAmount || !repaymentMonths) return 0;
    return Math.ceil(numericAmount / repaymentMonths);
  }, [numericAmount, repaymentMonths]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!employeeId) {
      setError("Please select an employee.");
      return;
    }
    if (!numericAmount || numericAmount < 100) {
      setError("Please enter a valid advance amount of at least ₹100.");
      return;
    }

    onSubmit({
      employeeId,
      amount: numericAmount,
      repaymentMonths,
      status,
      disbursementRef: disbursementRef.trim(),
      reason: reason.trim() || "Direct advance recorded by Admin",
    });
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        <SheetHeader className="px-4 sm:px-6 py-3.5 sm:py-4 pr-12 border-b border-border/40 shrink-0">
          <SheetTitle className="text-base sm:text-lg font-bold text-foreground truncate">
            Record Employee Advance
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5 truncate">
            Log an advance given directly to an employee
          </SheetDescription>
        </SheetHeader>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
          {error && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {/* Employee Picker */}
          <FloatingField label="Select Employee *" className="pt-1">
            <Select value={employeeId} onValueChange={setEmployeeId}>
              <SelectTrigger className="w-full h-12 border-0 shadow-none bg-transparent text-xs sm:text-sm px-3 rounded-md cursor-pointer min-w-0 focus:ring-0">
                <SelectValue placeholder={isLoadingEmployees ? "Loading employees..." : "Choose an employee"}>
                  <span className="truncate block">
                    {selectedEmployeeLabel || (isLoadingEmployees ? "Loading employees..." : "Choose an employee")}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {employees.map((emp) => {
                  const id = String(emp._id || emp.id);
                  const name = emp.name || `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || emp.email;
                  return (
                    <SelectItem key={id} value={id} className="text-xs cursor-pointer">
                      <span className="font-semibold">{name}</span>
                      {emp.employeeId ? <span className="text-muted-foreground ml-1.5">({emp.employeeId})</span> : null}
                      {emp.department ? <span className="text-muted-foreground ml-1">· {emp.department}</span> : null}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </FloatingField>

          {/* Amount */}
          <div className="space-y-2 pt-1">
            <FloatingField
              label="Advance Amount (₹) *"
              icon={IndianRupee}
              type="number"
              min="100"
              step="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount (e.g. 5000)"
              inputClassName="font-bold font-mono"
              required
            />

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                    Number(amount) === preset
                      ? "bg-primary/10 border-primary/40 text-primary"
                      : "bg-muted/40 border-border/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  ₹{preset.toLocaleString("en-IN")}
                </button>
              ))}
            </div>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Payout Status</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus("DISBURSED")}
                className={`h-9 px-2.5 sm:px-3 rounded-md text-xs font-semibold border inline-flex items-center justify-center gap-1.5 min-w-0 transition-all cursor-pointer ${
                  status === "DISBURSED"
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted/30 border-border/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                <BadgeCheck className="size-3.5 shrink-0" />
                <span className="truncate">Disbursed</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus("APPROVED")}
                className={`h-9 px-2.5 sm:px-3 rounded-md text-xs font-semibold border inline-flex items-center justify-center gap-1.5 min-w-0 transition-all cursor-pointer ${
                  status === "APPROVED"
                    ? "bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-300"
                    : "bg-muted/30 border-border/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                <CheckCircle2 className="size-3.5 shrink-0" />
                <span className="truncate">Pending Payout</span>
              </button>
            </div>
          </div>

          {/* Repayment Plan */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <CalendarClock className="size-3.5 text-primary shrink-0" />
              <span>Repayment Tenure</span>
            </label>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {TENURE_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setRepaymentMonths(m)}
                  className={`h-9 px-1.5 sm:px-2 rounded-md text-[11px] sm:text-xs font-semibold border min-w-0 truncate transition-all cursor-pointer ${
                    repaymentMonths === m
                      ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                      : "bg-muted/30 border-border/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {m} {m === 1 ? "Mo" : "Mos"}
                </button>
              ))}
            </div>
            {numericAmount >= 100 && (
              <div className="px-3 py-2 rounded-md bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Monthly deduction</span>
                <span className="font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ₹{monthlyEmi.toLocaleString("en-IN")}/mo × {repaymentMonths}
                </span>
              </div>
            )}
          </div>

          {/* UTR / Reference */}
          <FloatingField
            label="Payment Mode / UTR Ref (Optional)"
            type="text"
            value={disbursementRef}
            onChange={(e) => setDisbursementRef(e.target.value)}
            placeholder="e.g. Cash, UPI, or UTR42910482"
            inputClassName="font-mono"
            className="pt-1"
          />

          {/* Reason / Note */}
          <FloatingField label="Reason / Note (Optional)" className="pt-1">
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Cash advance given for travel / personal emergency"
              className="w-full text-xs sm:text-sm p-3 bg-transparent border-0 focus:outline-none focus:ring-0 resize-none rounded-md"
            />
          </FloatingField>

          </div>

          {/* Sticky Actions Footer */}
          <div className="px-4 py-2.5 sm:px-6 sm:py-3 border-t border-border/40 bg-muted/20 grid grid-cols-2 gap-2.5 shrink-0 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] sm:pb-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Banknote className="size-3.5" />
                  <span>Save Advance</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

