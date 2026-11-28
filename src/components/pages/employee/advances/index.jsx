"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Trash2,
  Zap,
  Wallet,
  BadgeCheck,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import useNotification from "@/store/hooks/useNotification";
import { AdvanceFrontendService } from "@/services/frontend/advance";
import RequestAdvanceModal from "./fragments/request-advance-modal";

const STATUS_BADGE = {
  PENDING: {
    label: "Pending",
    icon: Clock,
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  APPROVED: {
    label: "Approved",
    icon: CheckCircle2,
    badgeClass: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
  },
  DISBURSED: {
    label: "Disbursed",
    icon: BadgeCheck,
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    badgeClass: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
  },
};

export function EmployeeAdvancesView() {
  const notify = useNotification();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [cancellingId, setCancellingId] = useState(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["employee-advances"],
    queryFn: () => AdvanceFrontendService.getMyAdvances(),
    staleTime: 1000 * 60 * 2,
  });

  const applyMutation = useMutation({
    mutationFn: (payload) => AdvanceFrontendService.requestAdvance(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-advances"] });
      notify.success("Salary advance request submitted for admin approval");
      setIsModalOpen(false);
    },
    onError: (err) => {
      notify.error(err?.response?.data?.message || "Failed to submit advance request");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => AdvanceFrontendService.cancelAdvance(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-advances"] });
      notify.success("Advance request cancelled");
      setCancellingId(null);
    },
    onError: (err) => {
      notify.error(err?.response?.data?.message || "Failed to cancel advance request");
      setCancellingId(null);
    },
  });

  const advances = useMemo(() => data?.advances || [], [data]);
  const summary = data?.summary || {
    pendingAmount: 0,
    approvedAmount: 0,
    disbursedAmount: 0,
    maxRecommended: 0,
  };
  const employee = data?.employee || {};

  const filteredAdvances = useMemo(() => {
    if (activeTab === "all") return advances;
    return advances.filter((item) => item.status === activeTab.toUpperCase());
  }, [advances, activeTab]);

  const counts = useMemo(
    () => ({
      all: advances.length,
      pending: advances.filter((a) => a.status === "PENDING").length,
      approved: advances.filter((a) => a.status === "APPROVED").length,
      disbursed: advances.filter((a) => a.status === "DISBURSED").length,
      rejected: advances.filter((a) => a.status === "REJECTED").length,
    }),
    [advances]
  );

  const handleCancel = (id) => {
    if (!window.confirm("Cancel this pending salary advance request?")) return;
    setCancellingId(id);
    cancelMutation.mutate(id);
  };

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-3 sm:pb-6">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 sm:size-10 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <Banknote className="size-4.5 sm:size-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold tracking-tight text-foreground truncate">
                Salary Advance
              </h1>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                Request advance salary &amp; track payouts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => refetch()}
              disabled={isFetching}
              className="size-8.5 rounded-md border-border/60 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setIsModalOpen(true)}
              className="h-8.5 px-3 rounded-md text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Request</span>
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-md border border-border/60 bg-amber-500/5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Pending Approval</span>
              <Clock className="size-3.5 text-amber-500" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-foreground mt-1">
              ₹{Number(summary.pendingAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div className="p-3 rounded-md border border-border/60 bg-sky-500/5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Approved (Unpaid)</span>
              <CheckCircle2 className="size-3.5 text-sky-500" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-foreground mt-1">
              ₹{Number(summary.approvedAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div className="p-3 rounded-md border border-border/60 bg-emerald-500/5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Disbursed Total</span>
              <BadgeCheck className="size-3.5 text-emerald-600" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
              ₹{Number(summary.disbursedAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div className="p-3 rounded-md border border-border/60 bg-muted/30">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Suggested Limit</span>
              <Wallet className="size-3.5 text-muted-foreground" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-foreground mt-1">
              {summary.maxRecommended > 0
                ? `₹${Number(summary.maxRecommended).toLocaleString("en-IN")}`
                : "Flexible"}
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-muted/60 border border-border/50 rounded-md overflow-x-auto no-scrollbar">
          {[
            { id: "all", label: "All", count: counts.all },
            { id: "pending", label: "Pending", count: counts.pending },
            { id: "approved", label: "Approved", count: counts.approved },
            { id: "disbursed", label: "Disbursed", count: counts.disbursed },
            { id: "rejected", label: "Rejected", count: counts.rejected },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-muted text-muted-foreground">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-md" />
            ))}
          </div>
        ) : filteredAdvances.length === 0 ? (
          <div className="py-12 px-4 text-center border border-dashed border-border/70 rounded-md bg-muted/20">
            <div className="size-12 rounded-full bg-background border border-border/60 flex items-center justify-center mx-auto mb-3">
              <Banknote className="size-5 text-muted-foreground" />
            </div>
            <h3 className="text-sm font-bold text-foreground">No Advance Requests</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
              Need funds before payday? Tap Request to submit a salary advance application.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => setIsModalOpen(true)}
              className="mt-4 h-8.5 px-3.5 rounded-md text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Request Advance</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredAdvances.map((item) => {
              const cfg = STATUS_BADGE[item.status] || STATUS_BADGE.PENDING;
              const StatusIcon = cfg.icon;
              const monthlyEmi = Math.ceil((Number(item.amount) || 0) / (item.repaymentMonths || 1));

              return (
                <div
                  key={item._id}
                  className="p-3.5 rounded-md border border-border/60 bg-background hover:border-border transition-all space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base sm:text-lg font-bold font-mono text-foreground">
                          ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                        </span>
                        {item.urgency === "URGENT" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            <Zap className="size-3" /> Urgent
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Repayment: <strong className="text-foreground">₹{monthlyEmi.toLocaleString("en-IN")}/mo</strong> × {item.repaymentMonths || 1}{" "}
                        {(item.repaymentMonths || 1) === 1 ? "month" : "months"}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${cfg.badgeClass}`}
                    >
                      <StatusIcon className="size-3" />
                      <span>{cfg.label}</span>
                    </span>
                  </div>

                  <div className="p-2.5 rounded-md bg-muted/30 border border-border/40 text-xs text-foreground/90">
                    {item.reason}
                  </div>

                  {item.disbursementRef && (
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                      <Receipt className="size-3.5 shrink-0" />
                      <span>Payout Ref / UTR: <strong className="font-mono">{item.disbursementRef}</strong></span>
                    </div>
                  )}

                  {item.adminRemarks && (
                    <p className="text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground">Admin note:</span> {item.adminRemarks}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                    <span>
                      Requested{" "}
                      {new Date(item.appliedAt || item.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>

                    {item.status === "PENDING" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cancellingId === item._id}
                        onClick={() => handleCancel(item._id)}
                        className="h-7 px-2.5 rounded-md text-[11px] font-semibold border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 gap-1 cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                        <span>{cancellingId === item._id ? "Cancelling..." : "Cancel"}</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RequestAdvanceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={(payload) => applyMutation.mutate(payload)}
        isSubmitting={applyMutation.isPending}
        monthlySalary={employee.salary || 0}
        maxRecommended={summary.maxRecommended || 0}
      />
    </div>
  );
}

export default EmployeeAdvancesView;

