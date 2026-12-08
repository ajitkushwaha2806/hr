"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CalendarDays,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Calendar,
  UserCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import useNotification from "@/store/hooks/useNotification";
import { LeaveFrontendService } from "@/services/frontend/leave";
import posthog from "posthog-js";
import ApplyLeaveModal from "./fragments/apply-leave-modal";

export function EmployeeLeavesView() {
  const notify = useNotification();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [cancellingId, setCancellingId] = useState(null);

  const fetchLeaves = useCallback(
    async (showLoading = true) => {
      try {
        if (showLoading) setIsLoading(true);
        const res = await LeaveFrontendService.getMyLeaves();
        setData(res);
      } catch (err) {
        notify.error(err.message || "Failed to load leaves");
      } finally {
        setIsLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    let isSubscribed = true;
    LeaveFrontendService.getMyLeaves()
      .then((res) => {
        if (isSubscribed && res) setData(res);
      })
      .catch((err) => {
        if (isSubscribed) notify.error(err.message || "Failed to load leaves");
      })
      .finally(() => {
        if (isSubscribed) setIsLoading(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [notify]);

  const handleApplyLeave = async (payload) => {
    try {
      setIsSubmitting(true);
      await LeaveFrontendService.applyLeave(payload);
      posthog.capture("leave_request_submitted", {
        leave_type: payload.type,
        day_type: payload.dayType,
      });
      notify.success("Leave request submitted! Awaiting admin approval.");
      setIsApplyModalOpen(false);
      await fetchLeaves(false);
    } catch (err) {
      notify.error(err.message || "Failed to apply for leave");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelLeave = async (leaveId) => {
    if (!window.confirm("Are you sure you want to cancel this pending leave request?")) {
      return;
    }

    try {
      setCancellingId(leaveId);
      await LeaveFrontendService.cancelLeave(leaveId);
      posthog.capture("leave_request_cancelled");
      notify.success("Leave request cancelled successfully");
      await fetchLeaves(false);
    } catch (err) {
      notify.error(err.message || "Failed to cancel leave");
    } finally {
      setCancellingId(null);
    }
  };

  const quota = data?.quota || {
    monthlyQuota: 2,
    usedThisMonth: 0,
    pendingThisMonth: 0,
    availableBalance: 2,
    month: "2026-10",
  };

  const leaves = data?.leaves || [];

  const filteredLeaves = leaves.filter((item) => {
    if (activeTab === "all") return true;
    if (activeTab === "pending") return item.status === "PENDING";
    if (activeTab === "approved") return item.status === "APPROVED";
    if (activeTab === "rejected") return item.status === "REJECTED";
    return true;
  });

  const pendingCount = leaves.filter((l) => l.status === "PENDING").length;
  const approvedCount = leaves.filter((l) => l.status === "APPROVED").length;
  const rejectedCount = leaves.filter((l) => l.status === "REJECTED").length;

  const filterTabs = [
    { value: "all", label: "All", count: leaves.length },
    { value: "pending", label: "Pending", count: pendingCount },
    { value: "approved", label: "Approved", count: approvedCount },
    { value: "rejected", label: "Rejected", count: rejectedCount },
  ];

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">
        {/* Header matching Salary Advance */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CalendarDays className="size-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                My Leaves
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                Apply for leave &amp; track your monthly quota
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => fetchLeaves(true)}
              disabled={isLoading}
              className="size-8.5 rounded-md border-border/60 shadow-2xs cursor-pointer"
              title="Refresh leave balance"
            >
              <RefreshCw
                className={`size-3.5 ${isLoading ? "animate-spin text-primary" : ""}`}
              />
            </Button>
            <Button
              type="button"
              onClick={() => setIsApplyModalOpen(true)}
              className="h-8.5 px-3.5 rounded-md text-xs font-semibold gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="size-3.5" />
              <span>Request</span>
            </Button>
          </div>
        </div>

        {/* 4 Tinted Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Available</p>
              <p className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {quota.availableBalance}d
              </p>
            </div>
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
          </div>

          <div className="rounded-md border border-blue-500/20 bg-blue-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Used</p>
              <p className="text-lg sm:text-xl font-extrabold text-foreground mt-1">
                {quota.usedThisMonth}d
              </p>
            </div>
            <CalendarDays className="size-4 text-blue-500 shrink-0" />
          </div>

          <div className="rounded-md border border-amber-500/20 bg-amber-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Pending</p>
              <p className="text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {pendingCount}
              </p>
            </div>
            <Clock className="size-4 text-amber-500 shrink-0" />
          </div>

          <div className="rounded-md border border-border/60 bg-slate-50/80 dark:bg-zinc-800/40 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Monthly Quota</p>
              <p className="text-lg sm:text-xl font-extrabold text-foreground mt-1">
                {quota.monthlyQuota}d
              </p>
            </div>
            <Calendar className="size-4 text-muted-foreground/70 shrink-0" />
          </div>
        </div>

        {/* Filter Tabs Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-md border border-border/50 bg-slate-50/50 dark:bg-zinc-950/40 p-1.5">
          {filterTabs.map((tab) => {
            const active = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                className={cn(
                  "h-7.5 px-2.5 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer shrink-0",
                  active
                    ? "bg-white dark:bg-zinc-900 text-foreground shadow-2xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "px-1.5 py-0.2 rounded text-[10px] font-bold",
                    active
                      ? "bg-muted text-foreground"
                      : "bg-muted/60 text-muted-foreground"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Requests List */}
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-md" />
            ))}
          </div>
        ) : filteredLeaves.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border/60 rounded-md space-y-2">
            <CalendarDays className="size-8 text-muted-foreground/50 mx-auto" />
            <p className="text-sm font-semibold text-foreground">No leave requests found</p>
            <p className="text-xs text-muted-foreground">
              {activeTab === "all"
                ? `You have ${quota.availableBalance} days of casual leaves available this month.`
                : `No ${activeTab} leave applications in your account.`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredLeaves.map((req) => {
              const isPending = req.status === "PENDING";
              const isApproved = req.status === "APPROVED";
              const isRejected = req.status === "REJECTED";
              const isCancelled = req.status === "CANCELLED";

              const dayTypeLabel =
                req.dayType === "FIRST_HALF"
                  ? "Half Day (1st Half)"
                  : req.dayType === "SECOND_HALF"
                  ? "Half Day (2nd Half)"
                  : `${req.daysCount} Day${req.daysCount > 1 ? "s" : ""}`;

              const appliedDateFormatted =
                req.appliedAt || req.createdAt
                  ? new Date(req.appliedAt || req.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "";

              return (
                <div
                  key={req._id || req.id}
                  className="p-3.5 sm:p-4 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground">
                          {req.type || "Casual Leave"}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${
                            req.type === "Loss of Pay"
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                              : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                          }`}
                        >
                          {req.type === "Loss of Pay" ? "Unpaid" : "Paid"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {req.startDate}
                        {req.startDate !== req.endDate ? ` → ${req.endDate}` : ""} &middot;{" "}
                        {dayTypeLabel}
                      </p>
                    </div>

                    {isPending && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 shrink-0">
                        <Clock className="size-3" />
                        Pending
                      </span>
                    )}
                    {isApproved && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 shrink-0">
                        <CheckCircle2 className="size-3" />
                        Approved
                      </span>
                    )}
                    {isRejected && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 shrink-0">
                        <XCircle className="size-3" />
                        Rejected
                      </span>
                    )}
                    {isCancelled && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 shrink-0">
                        Cancelled
                      </span>
                    )}
                  </div>

                  <div className="rounded-md bg-slate-50/80 dark:bg-zinc-800/50 border border-border/40 px-3 py-2 text-xs text-foreground/90 leading-relaxed">
                    {req.reason}
                  </div>

                  {(req.adminRemarks || req.reviewedBy) && (
                    <div className="text-[11px] p-2 rounded-md bg-primary/5 border border-primary/15 flex items-start gap-2">
                      <UserCheck className="size-3.5 text-primary shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-foreground">
                          {req.reviewedBy ? `Reviewed by ${req.reviewedBy}` : "Admin Review"}
                        </span>
                        {req.adminRemarks && (
                          <p className="text-muted-foreground">{req.adminRemarks}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>{appliedDateFormatted ? `Requested ${appliedDateFormatted}` : ""}</span>

                    {isPending && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelLeave(req._id || req.id)}
                        disabled={cancellingId === (req._id || req.id)}
                        className="h-7 px-2.5 rounded-md text-[11px] font-semibold text-rose-600 border-rose-200 hover:bg-rose-50 gap-1 cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                        <span>
                          {cancellingId === (req._id || req.id) ? "Cancelling..." : "Cancel"}
                        </span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ApplyLeaveModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        quota={quota}
        onSubmit={handleApplyLeave}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}

export default EmployeeLeavesView;
