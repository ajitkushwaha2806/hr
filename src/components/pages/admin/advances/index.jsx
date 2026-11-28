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
  Receipt,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/global/table";
import { Asset } from "@/components/common/Asset";
import useNotification from "@/store/hooks/useNotification";
import { AdvanceFrontendService } from "@/services/frontend/advance";
import AdvanceActionModal from "./fragments/advance-action-modal";
import RecordAdvanceModal from "./fragments/record-advance-modal";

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
          (item.reason || "").toLowerCase().includes(q) ||
          (item.disbursementRef || "").toLowerCase().includes(q)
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
              className="size-8 rounded-full border border-border/60 shrink-0"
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
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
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
            {row.disbursementRef && (
              <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 truncate">
                UTR: {row.disbursementRef}
              </p>
            )}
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
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cfg.badgeClass}`}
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
              <span className="text-[11px] text-muted-foreground font-medium">Completed</span>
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
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Asset
                src={row.avatar}
                name={row.employeeName || "Employee"}
                className="size-8.5 rounded-full border border-border/60 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground truncate">{row.employeeName}</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {row.department || "General"}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border shrink-0 ${cfg.badgeClass}`}
            >
              <StatusIcon className="size-3" />
              <span>{cfg.label}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold font-mono text-foreground">
                ₹{Number(row.amount || 0).toLocaleString("en-IN")}
              </span>
              {row.urgency === "URGENT" && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <Zap className="size-2.5" /> Urgent
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">
              ₹{emi.toLocaleString("en-IN")}/mo × {row.repaymentMonths || 1}m
            </span>
          </div>

          {row.reason && (
            <div className="text-xs bg-muted/30 p-2 rounded-md border border-border/40 text-foreground/90">
              {row.reason}
            </div>
          )}

          {row.disbursementRef && (
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
              <Receipt className="size-3 shrink-0" />
              <span className="font-mono">UTR: {row.disbursementRef}</span>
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
    <div className="flex flex-col m-0 sm:m-4 space-y-4 min-w-0 pb-3 sm:pb-6">
      <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs space-y-4 min-w-0">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-md border border-border/60 bg-amber-500/5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Pending ({stats.pending})</span>
              <Clock className="size-3.5 text-amber-500" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-foreground mt-1">
              ₹{Number(stats.pendingAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="p-3 rounded-md border border-border/60 bg-sky-500/5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Approved ({stats.approved})</span>
              <CheckCircle2 className="size-3.5 text-sky-500" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-foreground mt-1">
              ₹{Number(stats.approvedAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="p-3 rounded-md border border-border/60 bg-emerald-500/5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Disbursed ({stats.disbursed})</span>
              <Banknote className="size-3.5 text-emerald-600" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
              ₹{Number(stats.disbursedAmount || 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="p-3 rounded-md border border-border/60 bg-rose-500/5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span>Rejected</span>
              <XCircle className="size-3.5 text-rose-500" />
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-foreground mt-1">
              {stats.rejected}
            </p>
          </div>
        </div>

        <DataTable
          title="Salary Advances"
          subtitle="Review, approve, and track employee advance disbursements"
          columns={columns}
          data={filteredAdvances}
          isLoading={isLoading}
          searchable
          searchPlaceholder="Search name, dept, reason..."
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filterTabs={filterTabs}
          activeFilterTab={statusFilter}
          onFilterTabChange={setStatusFilter}
          actions={
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="outline"
                size="icon"
                onClick={() => refetch()}
                disabled={isFetching}
                className="size-8.5 rounded-md border-border/60 cursor-pointer shrink-0"
                title="Refresh advance requests"
              >
                <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
              </Button>
              <Button
                size="sm"
                onClick={() => setIsRecordModalOpen(true)}
                className="h-8.5 px-3 rounded-md text-xs font-semibold gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="size-3.5" />
                <span>Record Advance</span>
              </Button>
            </div>
          }
          pagination
          pageSize={10}
          emptyState={{
            title: "No Salary Advance Requests",
            description: "Advance requests from employees will appear here for review.",
          }}
          renderMobileCard={renderMobileCard}
        />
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
