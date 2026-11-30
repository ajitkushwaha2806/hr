"use client";

import { useState, useMemo } from "react";
import axios from "axios";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileEdit,
  FileX,
  Loader2,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import DataTable from "@/components/global/table";
import { Asset } from "@/components/common/Asset";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useNotification from "@/store/hooks/useNotification";
import { cn } from "@/lib/utils";

const REQUESTED_STATUS_LABELS = {
  PRESENT: "Present",
  HALF_DAY: "Half Day",
  CHECK_OUT_FIX: "Missed Punch Out",
};

const STATUS_BADGES = {
  PENDING: {
    label: "Pending",
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    cls: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
    icon: XCircle,
  },
};

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, colorClass, isLoading }) {
  if (isLoading) {
    return (
      <div className="rounded-md border border-border/50 p-3 flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="h-6 w-10 rounded" />
        </div>
        <Skeleton className="size-7 rounded-md" />
      </div>
    );
  }
  return (
    <div className={cn("rounded-md border p-3 flex items-start justify-between gap-2", colorClass)}>
      <div>
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="text-xl font-bold text-foreground mt-0.5">{value ?? 0}</p>
      </div>
      <div className="size-7 rounded-md bg-background/60 border border-border/50 flex items-center justify-center shrink-0">
        <Icon className="size-3.5 text-muted-foreground" />
      </div>
    </div>
  );
}

// ─── Filter Tab ──────────────────────────────────────────────────────────────
function FilterTab({ tab, isActive, onClick }) {
  return (
    <button
      onClick={() => onClick(tab.value)}
      className={cn(
        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
        isActive
          ? "bg-white dark:bg-zinc-800 text-foreground shadow-xs border border-border/60"
          : "text-muted-foreground hover:text-foreground hover:bg-white/60 dark:hover:bg-zinc-800/60"
      )}
    >
      {tab.label}
      {tab.count > 0 && (
        <span
          className={cn(
            "text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none",
            isActive
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground"
          )}
        >
          {tab.count}
        </span>
      )}
    </button>
  );
}

export default function AdminAttendanceCorrectionsView() {
  const notify = useNotification();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null);
  const [adminRemarks, setAdminRemarks] = useState("");

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["admin-attendance-corrections"],
    queryFn: async () => {
      const res = await axios.get("/api/admin/attendance-corrections");
      return res.data?.data || { corrections: [], stats: {} };
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, action, remarks }) => {
      const res = await axios.patch("/api/admin/attendance-corrections", {
        id,
        action,
        adminRemarks: remarks,
      });
      return res.data;
    },
    onSuccess: (res) => {
      notify.success(res?.message || "Correction request updated");
      setReviewTarget(null);
      setAdminRemarks("");
      queryClient.invalidateQueries({ queryKey: ["admin-attendance-corrections"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-logs"] });
    },
    onError: (err) => {
      notify.error(err?.response?.data?.message || "Failed to review request");
    },
  });

  const corrections = useMemo(() => data?.corrections || [], [data?.corrections]);
  const stats = useMemo(
    () => data?.stats || { total: 0, pending: 0, approved: 0, rejected: 0 },
    [data?.stats]
  );

  const filterTabs = useMemo(
    () => [
      { value: "all", label: "All", count: stats.total || 0 },
      { value: "PENDING", label: "Pending", count: stats.pending || 0 },
      { value: "APPROVED", label: "Approved", count: stats.approved || 0 },
      { value: "REJECTED", label: "Rejected", count: stats.rejected || 0 },
    ],
    [stats]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return corrections.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (item.employeeName || "").toLowerCase().includes(q) ||
        (item.employeeEmail || "").toLowerCase().includes(q) ||
        (item.department || "").toLowerCase().includes(q) ||
        (item.date || "").includes(q) ||
        (item.reason || "").toLowerCase().includes(q)
      );
    });
  }, [corrections, statusFilter, searchQuery]);

  const openReview = (item, action) => {
    setReviewTarget({ item, action });
    setAdminRemarks("");
  };

  const handleConfirmReview = (e) => {
    e.preventDefault();
    if (!reviewTarget?.item?._id) return;
    if (reviewTarget.action === "REJECT" && adminRemarks.trim().length < 3) {
      notify.warning("Please enter a brief reason for rejection");
      return;
    }
    reviewMutation.mutate({
      id: reviewTarget.item._id,
      action: reviewTarget.action,
      remarks: adminRemarks.trim(),
    });
  };

  // ─── Desktop Columns ─────────────────────────────────────────────────────
  const columns = [
    {
      key: "employee",
      header: "Employee",
      render: (row) => (
        <div className="flex items-center gap-2.5 min-w-[160px]">
          <Asset
            src={row.avatar}
            name={row.employeeName || "Employee"}
            className="size-8.5 rounded-full border border-border/60 shrink-0 shadow-2xs"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">
              {row.employeeName || "Employee"}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {row.department || row.employeeEmail || "—"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (row) => {
        let formattedDate = row.date;
        try {
          formattedDate = format(new Date(`${row.date}T00:00:00`), "dd MMM yyyy");
        } catch {}
        return (
          <span className="text-[11px] font-mono text-muted-foreground whitespace-nowrap flex items-center gap-1.5">
            <Calendar className="size-3 text-muted-foreground/70 shrink-0" />
            {formattedDate}
          </span>
        );
      },
    },
    {
      key: "requestedStatus",
      header: "Requested As",
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md border bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-300">
          <span className="size-1.5 rounded-full bg-blue-500 shrink-0" />
          {REQUESTED_STATUS_LABELS[row.requestedStatus] || "Present"}
        </span>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      render: (row) => (
        <div
          className="max-w-[200px] lg:max-w-xs truncate text-xs text-muted-foreground"
          title={row.reason || "No reason provided"}
        >
          {row.reason || "—"}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => {
        const badge = STATUS_BADGES[row.status] || STATUS_BADGES.PENDING;
        const BadgeIcon = badge.icon;
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badge.cls}`}
          >
            <BadgeIcon className="size-3" />
            {badge.label}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Action",
      className: "text-right",
      render: (row) =>
        row.status === "PENDING" ? (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              size="sm"
              onClick={() => openReview(row, "APPROVE")}
              className="h-7 px-2.5 rounded-md text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1 cursor-pointer shadow-2xs"
            >
              <Check className="size-3" />
              <span>Approve</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openReview(row, "REJECT")}
              className="h-7 px-2.5 rounded-md text-[11px] font-semibold text-rose-600 border-rose-500/40 hover:bg-rose-500/10 gap-1 cursor-pointer shadow-2xs"
            >
              <X className="size-3" />
              <span>Reject</span>
            </Button>
          </div>
        ) : (
          <span className="text-[11px] text-muted-foreground/70 font-medium">
            {row.reviewedBy ? `By ${row.reviewedBy}` : "Reviewed"}
          </span>
        ),
    },
  ];

  // ─── Mobile Cards ─────────────────────────────────────────────────────────
  const renderMobileCards = () => {
    if (isLoading) {
      return Array.from({ length: 3 }).map((_, i) => (
        <div
          key={`skel-${i}`}
          className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-9 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-28 rounded" />
                <Skeleton className="h-2.5 w-20 rounded" />
              </div>
            </div>
            <Skeleton className="h-5 w-16 rounded-md" />
          </div>
          <Skeleton className="h-3.5 w-24 rounded" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
      ));
    }

    if (filtered.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center">
            <FileX className="size-5 text-muted-foreground/60" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground/80">No correction requests</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Employee attendance correction requests will appear here.
            </p>
          </div>
        </div>
      );
    }

    return filtered.map((row) => {
      const badge = STATUS_BADGES[row.status] || STATUS_BADGES.PENDING;
      const BadgeIcon = badge.icon;
      let formattedDate = row.date;
      try {
        formattedDate = format(new Date(`${row.date}T00:00:00`), "EEE, dd MMM yyyy");
      } catch {}

      return (
        <div
          key={row._id}
          className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5"
        >
          {/* Top: Employee + Status */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Asset
                src={row.avatar}
                name={row.employeeName || "Employee"}
                className="size-8.5 rounded-full border border-border/60 shrink-0 shadow-2xs"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground truncate">
                  {row.employeeName || "Employee"}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {row.department || row.employeeEmail || "—"}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold shrink-0 ${badge.cls}`}
            >
              <BadgeIcon className="size-3" />
              {badge.label}
            </span>
          </div>

          {/* Chips: Date + Requested Status */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10.5px] font-mono text-muted-foreground flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted/40 border border-border/50">
              <Calendar className="size-3 text-muted-foreground shrink-0" />
              {formattedDate}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold px-2 py-0.5 rounded-md border bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-300">
              <span className="size-1.5 rounded-full bg-blue-500 shrink-0" />
              {REQUESTED_STATUS_LABELS[row.requestedStatus] || "Present"}
            </span>
          </div>

          {/* Reason */}
          {row.reason && (
            <div className="text-xs bg-muted/30 p-2 rounded-md border border-border/40 leading-relaxed">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground/80 block mb-0.5">
                Reason
              </span>
              <p className="text-foreground/90">{row.reason}</p>
            </div>
          )}

          {/* Actions */}
          {row.status === "PENDING" ? (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => openReview(row, "REJECT")}
                className="h-8 rounded-md text-xs font-semibold text-rose-600 border-rose-500/40 hover:bg-rose-500/10 gap-1.5 cursor-pointer"
              >
                <X className="size-3.5" />
                <span>Reject</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => openReview(row, "APPROVE")}
                className="h-8 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer"
              >
                <Check className="size-3.5" />
                <span>Approve</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
              <span>Review Status</span>
              <span className="font-semibold text-foreground/80">
                {row.reviewedBy ? `By ${row.reviewedBy}` : "Completed"}
              </span>
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 sm:size-10 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <FileEdit className="size-4.5 sm:size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                Attendance Corrections
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                Approve or reject employee attendance correction requests
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-8 w-8 p-0 rounded-md border-border/60 cursor-pointer shrink-0"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          </Button>
        </div>

        {/* ── Stat Cards ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <StatCard
            label="Total"
            value={stats.total}
            icon={FileEdit}
            colorClass="border-slate-500/20 bg-slate-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Pending"
            value={stats.pending}
            icon={Clock}
            colorClass="border-amber-500/20 bg-amber-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Approved"
            value={stats.approved}
            icon={CheckCircle2}
            colorClass="border-emerald-500/20 bg-emerald-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Rejected"
            value={stats.rejected}
            icon={XCircle}
            colorClass="border-rose-500/20 bg-rose-500/5"
            isLoading={isLoading}
          />
        </div>

        {/* ── Filter Tabs ──────────────────────────────────────────────────── */}
        <div className="flex gap-1 overflow-x-auto rounded-md border border-border/50 bg-slate-50/50 dark:bg-zinc-800/50 p-1">
          {filterTabs.map((tab) => (
            <FilterTab
              key={tab.value}
              tab={tab}
              isActive={statusFilter === tab.value}
              onClick={setStatusFilter}
            />
          ))}
        </div>

        {/* ── Search Bar ───────────────────────────────────────────────────── */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by employee, date, or reason..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8.5 text-xs rounded-md border-border/60 bg-muted/30"
          />
        </div>

        {/* ── Error State ──────────────────────────────────────────────────── */}
        {error && (
          <p className="text-xs text-rose-600 text-center py-2">
            Failed to load corrections. Please refresh.
          </p>
        )}

        {/* ── Mobile Cards ─────────────────────────────────────────────────── */}
        <div className="sm:hidden space-y-2.5">{renderMobileCards()}</div>

        {/* ── Desktop Table ─────────────────────────────────────────────────── */}
        <div className="hidden sm:block">
          <DataTable
            columns={columns}
            data={filtered}
            isLoading={isLoading}
            pagination
            pageSize={20}
            emptyState={{
              icon: <FileEdit className="size-6 text-muted-foreground" />,
              title: "No correction requests",
              description: "Employee attendance correction requests will appear here.",
            }}
          />
        </div>
      </div>

      {/* ── Approve / Reject Modal ────────────────────────────────────────── */}
      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => !open && setReviewTarget(null)}
      >
        <DialogContent className="sm:max-w-md rounded-md">
          {reviewTarget && (
            <form onSubmit={handleConfirmReview} className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-base font-bold">
                  {reviewTarget.action === "APPROVE"
                    ? "Approve Attendance Correction"
                    : "Reject Attendance Correction"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {reviewTarget.action === "APPROVE"
                    ? `Approving will mark ${reviewTarget.item.employeeName} present for ${reviewTarget.item.date}.`
                    : `Provide a reason for rejecting ${reviewTarget.item.employeeName}'s request for ${reviewTarget.item.date}.`}
                </DialogDescription>
              </DialogHeader>

              <textarea
                rows={3}
                value={adminRemarks}
                onChange={(e) => setAdminRemarks(e.target.value)}
                placeholder={
                  reviewTarget.action === "APPROVE"
                    ? "Optional note for employee..."
                    : "Reason for rejection (required)..."
                }
                required={reviewTarget.action === "REJECT"}
                className="w-full rounded-md border border-border bg-background p-3 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              />

              <DialogFooter className="grid grid-cols-2 gap-2 sm:gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReviewTarget(null)}
                  disabled={reviewMutation.isPending}
                  className="h-10 rounded-md text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={reviewMutation.isPending}
                  className={`h-10 rounded-md text-xs font-semibold cursor-pointer ${
                    reviewTarget.action === "APPROVE"
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-rose-600 hover:bg-rose-700 text-white"
                  }`}
                >
                  {reviewMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : reviewTarget.action === "APPROVE" ? (
                    "Confirm Approval"
                  ) : (
                    "Confirm Rejection"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
