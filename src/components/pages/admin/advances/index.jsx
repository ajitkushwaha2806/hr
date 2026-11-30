"use client";

import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  X,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  Zap,
  Banknote,
  Plus,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import DataTable from "@/components/global/table";
import { Asset } from "@/components/common/Asset";
import { cn } from "@/lib/utils";
import useNotification from "@/store/hooks/useNotification";
import { AdvanceFrontendService } from "@/services/frontend/advance";
import AdvanceActionModal from "./fragments/advance-action-modal";
import RecordAdvanceModal from "./fragments/record-advance-modal";

const STATUS_BADGE = {
  PENDING: {
    label: "Pending",
    icon: Clock,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
  APPROVED: {
    label: "Approved",
    icon: CheckCircle2,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800",
  },
  DISBURSED: {
    label: "Disbursed",
    icon: BadgeCheck,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
  },
};

export default function AdminAdvancesManagement() {
  const notify = useNotification();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionModal, setActionModal] = useState({ open: false, mode: "DISBURSE", request: null });
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin-advances"],
    queryFn: () => AdvanceFrontendService.adminGetAdvances(),
    staleTime: 1000 * 60 * 2,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => AdvanceFrontendService.adminCreateAdvance(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-advances"] });
      notify.success("Salary advance recorded successfully");
      setIsRecordModalOpen(false);
    },
    onError: (err) => {
      notify.error(err?.response?.data?.message || "Failed to record advance");
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (payload) => AdvanceFrontendService.adminReviewAdvance(payload),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-advances"] });
      const msg =
        variables.action === "APPROVE"
          ? "Advance approved"
          : variables.action === "DISBURSE"
            ? "Advance marked as disbursed"
            : "Advance request rejected";
      notify.success(msg);
      setActionModal({ open: false, mode: "DISBURSE", request: null });
    },
    onError: (err) => {
      notify.error(err?.response?.data?.message || "Failed to update advance request");
    },
  });

  const advances = useMemo(() => data?.advances || [], [data]);
  const stats = useMemo(
    () =>
      data?.stats || {
        total: 0,
        pending: 0,
        approved: 0,
        disbursed: 0,
        rejected: 0,
        pendingAmount: 0,
        approvedAmount: 0,
        disbursedAmount: 0,
      },
    [data]
  );

  const filteredAdvances = useMemo(() => {
    return advances.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter.toUpperCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          (item.employeeName || "").toLowerCase().includes(q) ||
          (item.department || "").toLowerCase().includes(q) ||
          (item.reason || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [advances, statusFilter, searchQuery]);

  const filterTabs = useMemo(
    () => [
      { value: "all", label: "All", count: stats.total },
      { value: "pending", label: "Pending", count: stats.pending },
      { value: "approved", label: "Approved", count: stats.approved },
      { value: "disbursed", label: "Disbursed", count: stats.disbursed },
      { value: "rejected", label: "Rejected", count: stats.rejected },
    ],
    [stats]
  );

  const handleQuickApprove = useCallback(
    (advanceId) => {
      reviewMutation.mutate({ advanceId, action: "APPROVE" });
    },
    [reviewMutation]
  );

  const columns = useMemo(
    () => [
      {
        key: "employeeName",
        header: "Employee",
        render: (row) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <Asset
              src={row.avatar}
              name={row.employeeName || "Employee"}
              className="size-8 rounded-md border border-border/60 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">{row.employeeName || "—"}</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {row.department || "General"}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "amount",
        header: "Amount & Plan",
        render: (row) => {
          const emi = Math.ceil((Number(row.amount) || 0) / (row.repaymentMonths || 1));
          return (
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold font-mono text-foreground">
                  ₹{Number(row.amount || 0).toLocaleString("en-IN")}
                </span>
                {row.urgency === "URGENT" && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    <Zap className="size-2.5" /> Urgent
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground font-mono">
                ₹{emi.toLocaleString("en-IN")}/mo × {row.repaymentMonths || 1}m
              </p>
            </div>
          );
        },
      },
      {
        key: "reason",
        header: "Reason",
        render: (row) => (
          <div className="max-w-[240px]">
            <p className="text-xs text-foreground/90 truncate" title={row.reason}>
              {row.reason || "—"}
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (row) => {
          const cfg = STATUS_BADGE[row.status] || STATUS_BADGE.PENDING;
          const Icon = cfg.icon;
          return (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${cfg.badgeClass}`}
            >
              <Icon className="size-3" />
              <span>{cfg.label}</span>
            </span>
          );
        },
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (row) => {
          const isPending = row.status === "PENDING";
          const isApproved = row.status === "APPROVED";
          if (!isPending && !isApproved) {
            return (
              <span className="text-[11px] text-muted-foreground font-medium">
                {row.reviewedBy ? `By ${row.reviewedBy}` : "Completed"}
              </span>
            );
          }
          return (
            <div className="flex items-center justify-end gap-1.5">
              {isPending && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reviewMutation.isPending}
                  onClick={() => handleQuickApprove(row._id)}
                  className="h-7 px-2.5 rounded-md text-[11px] font-semibold border-sky-500/30 text-sky-600 hover:bg-sky-500/10 cursor-pointer"
                >
                  Approve
                </Button>
              )}
              <Button
                size="sm"
                disabled={reviewMutation.isPending}
                onClick={() => setActionModal({ open: true, mode: "DISBURSE", request: row })}
                className="h-7 px-2.5 rounded-md text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                Disburse
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={reviewMutation.isPending}
                onClick={() => setActionModal({ open: true, mode: "REJECT", request: row })}
                className="h-7 px-2 rounded-md text-[11px] font-semibold border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
              >
                Reject
              </Button>
            </div>
          );
        },
      },
    ],
    [handleQuickApprove, reviewMutation.isPending]
  );

  const renderMobileCard = useCallback(
    (row) => {
      const cfg = STATUS_BADGE[row.status] || STATUS_BADGE.PENDING;
      const StatusIcon = cfg.icon;
      const emi = Math.ceil((Number(row.amount) || 0) / (row.repaymentMonths || 1));
      const isPending = row.status === "PENDING";
      const isApproved = row.status === "APPROVED";

      return (
        <div
          key={row._id}
          className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Asset
                src={row.avatar}
                name={row.employeeName || "Employee"}
                className="size-9 rounded-md border border-border/60 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground truncate">{row.employeeName}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {row.department || "General"}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold border shrink-0 ${cfg.badgeClass}`}
            >
              <StatusIcon className="size-3" />
              <span>{cfg.label}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold font-mono text-foreground">
                ₹{Number(row.amount || 0).toLocaleString("en-IN")}
              </span>
              {row.urgency === "URGENT" && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <Zap className="size-2.5" /> Urgent
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">
              Repayment: <strong className="text-foreground">₹{emi.toLocaleString("en-IN")}/mo</strong> × {row.repaymentMonths || 1}m
            </span>
          </div>

          {row.reason && (
            <div className="text-xs bg-slate-50/80 dark:bg-zinc-800/50 px-3 py-2 rounded-md border border-border/40 text-foreground/90 leading-relaxed">
              {row.reason}
            </div>
          )}

          {row.reviewedBy && (
            <div className="text-[11px] text-muted-foreground font-medium">
              By {row.reviewedBy}
            </div>
          )}

          {(isPending || isApproved) && (
            <div className="flex items-center gap-2 pt-0.5">
              {isPending && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reviewMutation.isPending}
                  onClick={() => handleQuickApprove(row._id)}
                  className="flex-1 h-8 rounded-md text-xs font-semibold border-sky-500/30 text-sky-600 hover:bg-sky-500/10 cursor-pointer gap-1"
                >
                  <Check className="size-3.5" /> Approve
                </Button>
              )}
              <Button
                size="sm"
                disabled={reviewMutation.isPending}
                onClick={() => setActionModal({ open: true, mode: "DISBURSE", request: row })}
                className="flex-1 h-8 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer gap-1"
              >
                <BadgeCheck className="size-3.5" /> Disburse
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={reviewMutation.isPending}
                onClick={() => setActionModal({ open: true, mode: "REJECT", request: row })}
                className="h-8 px-3 rounded-md text-xs font-semibold border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                title="Reject"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      );
    },
    [handleQuickApprove, reviewMutation.isPending]
  );

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">
        {/* Header matching employee/advances */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <Banknote className="size-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                Salary Advances
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                Review, approve &amp; track disbursements
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => refetch()}
              disabled={isFetching}
              className="size-8.5 rounded-md border-border/60 shadow-2xs cursor-pointer"
              title="Refresh advance requests"
            >
              <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
            </Button>
            <Button
              type="button"
              onClick={() => setIsRecordModalOpen(true)}
              className="h-8.5 px-3.5 rounded-md text-xs font-semibold gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="size-3.5" />
              <span>Record</span>
            </Button>
          </div>
        </div>

        {/* 4 Tinted Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-md border border-amber-500/20 bg-amber-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                Pending ({stats.pending})
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-mono text-foreground mt-1">
                ₹{Number(stats.pendingAmount || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <Clock className="size-4 text-amber-500 shrink-0" />
          </div>

          <div className="rounded-md border border-sky-500/20 bg-sky-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                Approved ({stats.approved})
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-mono text-foreground mt-1">
                ₹{Number(stats.approvedAmount || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <CheckCircle2 className="size-4 text-sky-500 shrink-0" />
          </div>

          <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">
                Disbursed ({stats.disbursed})
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                ₹{Number(stats.disbursedAmount || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <Banknote className="size-4 text-emerald-500 shrink-0" />
          </div>

          <div className="rounded-md border border-rose-500/20 bg-rose-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Rejected</p>
              <p className="text-lg sm:text-xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-1">
                {stats.rejected}
              </p>
            </div>
            <XCircle className="size-4 text-rose-500 shrink-0" />
          </div>
        </div>

        {/* Filter Tabs Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-md border border-border/50 bg-slate-50/50 dark:bg-zinc-950/40 p-1.5">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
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

        {/* Search Input */}
        <div className="relative">
          <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by employee, department, or reason..."
            className="h-9.5 pl-9 rounded-md text-xs sm:text-sm"
          />
        </div>

        {/* Mobile Cards List */}
        <div className="sm:hidden space-y-2.5">
          {isLoading ? (
            [1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full rounded-md" />)
          ) : filteredAdvances.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-border/60 rounded-md space-y-1.5">
              <Banknote className="size-7 text-muted-foreground/50 mx-auto" />
              <p className="text-sm font-semibold text-foreground">
                No Salary Advance Requests
              </p>
              <p className="text-xs text-muted-foreground">
                Advance requests from employees will appear here for review.
              </p>
            </div>
          ) : (
            filteredAdvances.map((row) => renderMobileCard(row))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block">
          <DataTable
            columns={columns}
            data={filteredAdvances}
            isLoading={isLoading}
            pagination
            pageSize={10}
            emptyState={{
              title: "No Salary Advance Requests",
              description: "Advance requests from employees will appear here for review.",
            }}
          />
        </div>
      </div>

      <AdvanceActionModal
        key={`${actionModal.mode}-${actionModal.request?._id || "none"}`}
        isOpen={actionModal.open}
        mode={actionModal.mode}
        request={actionModal.request}
        onClose={() => setActionModal({ open: false, mode: "DISBURSE", request: null })}
        onConfirm={(payload) => reviewMutation.mutate(payload)}
        isSubmitting={reviewMutation.isPending}
      />

      <RecordAdvanceModal
        key={isRecordModalOpen ? "record-open" : "record-closed"}
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        onSubmit={(payload) => createMutation.mutate(payload)}
        isSubmitting={createMutation.isPending}
      />
    </div>
  );
}
