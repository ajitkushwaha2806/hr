"use client";

import { useState, useMemo } from "react";
import axios from "axios";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileEdit,
  Plus,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import useNotification from "@/store/hooks/useNotification";
import RequestCorrectionSheet from "./request-correction-sheet";

const REQUESTED_STATUS_LABELS = {
  PRESENT: "Present",
  HALF_DAY: "Half Day",
  CHECK_OUT_FIX: "Half Day",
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

export default function EmployeeAttendanceCorrectionsView() {
  const notify = useNotification();
  const queryClient = useQueryClient();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["employee-attendance-corrections"],
    queryFn: async () => {
      const res = await axios.get("/api/employee/attendance-corrections");
      return res.data?.data || { corrections: [], stats: {} };
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const submitMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await axios.post("/api/employee/attendance-corrections", payload);
      return res.data;
    },
    onSuccess: (res) => {
      notify.success(res?.message || "Correction request submitted");
      setIsSheetOpen(false);
      queryClient.invalidateQueries({ queryKey: ["employee-attendance-corrections"] });
    },
    onError: (err) => {
      notify.error(err?.response?.data?.message || "Failed to submit correction request");
    },
  });

  const corrections = useMemo(() => data?.corrections || [], [data?.corrections]);
  const stats = data?.stats || { total: 0, pending: 0, approved: 0, rejected: 0 };

  const filterTabs = [
    { value: "all", label: "All", count: stats.total || 0 },
    { value: "PENDING", label: "Pending", count: stats.pending || 0 },
    { value: "APPROVED", label: "Approved", count: stats.approved || 0 },
    { value: "REJECTED", label: "Rejected", count: stats.rejected || 0 },
  ];

  const filteredCorrections = useMemo(() => {
    if (statusFilter === "all") return corrections;
    return corrections.filter((c) => c.status === statusFilter);
  }, [corrections, statusFilter]);

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">
        {/* Header matching Salary Advance */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileEdit className="size-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                Attendance Corrections
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                Request attendance fixes &amp; track approval status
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
              title="Refresh"
            >
              <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
            </Button>
            <Button
              type="button"
              onClick={() => setIsSheetOpen(true)}
              className="h-8.5 px-3.5 rounded-md text-xs font-semibold gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="size-3.5" />
              <span>Request</span>
            </Button>
          </div>
        </div>

        {/* 4 Tinted Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-md border border-border/60 bg-slate-50/80 dark:bg-zinc-800/40 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Total Requests</p>
              <p className="text-lg sm:text-xl font-extrabold text-foreground mt-1">
                {stats.total || 0}
              </p>
            </div>
            <FileEdit className="size-4 text-muted-foreground/70 shrink-0" />
          </div>

          <div className="rounded-md border border-amber-500/20 bg-amber-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Pending Approval</p>
              <p className="text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {stats.pending || 0}
              </p>
            </div>
            <Clock className="size-4 text-amber-500 shrink-0" />
          </div>

          <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Approved</p>
              <p className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {stats.approved || 0}
              </p>
            </div>
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
          </div>

          <div className="rounded-md border border-rose-500/20 bg-rose-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Rejected</p>
              <p className="text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
                {stats.rejected || 0}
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

        {/* Requests List */}
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-md" />
            ))}
          </div>
        ) : filteredCorrections.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border/60 rounded-md space-y-2">
            <FileEdit className="size-8 text-muted-foreground/50 mx-auto" />
            <p className="text-sm font-semibold text-foreground">
              No correction requests found
            </p>
            <p className="text-xs text-muted-foreground">
              Tap &ldquo;+ Request&rdquo; to submit a date and reason for admin review.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCorrections.map((item) => {
              const badge = STATUS_BADGES[item.status] || STATUS_BADGES.PENDING;
              const BadgeIcon = badge.icon;
              let formattedDate = item.date;
              try {
                formattedDate = format(new Date(`${item.date}T00:00:00`), "dd MMM yyyy");
              } catch {}
              let requestedAtLabel = "";
              try {
                if (item.appliedAt || item.createdAt) {
                  requestedAtLabel = format(
                    new Date(item.appliedAt || item.createdAt),
                    "dd MMM yyyy"
                  );
                }
              } catch {}

              return (
                <div
                  key={item._id}
                  className="p-3.5 sm:p-4 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                          <Calendar className="size-3.5 text-primary" />
                          {formattedDate}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-primary/10 text-primary border border-primary/20">
                          {REQUESTED_STATUS_LABELS[item.requestedStatus] || "Present"}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold shrink-0 ${badge.cls}`}
                    >
                      <BadgeIcon className="size-3" />
                      {badge.label}
                    </span>
                  </div>

                  <div className="rounded-md bg-slate-50/80 dark:bg-zinc-800/50 border border-border/40 px-3 py-2 text-xs text-foreground/90 leading-relaxed">
                    {item.reason}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {requestedAtLabel ? `Requested ${requestedAtLabel}` : ""}
                    </span>
                    {item.adminRemarks && (
                      <span className="truncate">
                        <strong className="text-foreground">Note:</strong> {item.adminRemarks}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <RequestCorrectionSheet
        isOpen={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        onSubmit={(payload) => submitMutation.mutate(payload)}
        isSubmitting={submitMutation.isPending}
      />
    </div>
  );
}
