"use client";

import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Plus,
  Building2,
  Users,
  Briefcase,
  RefreshCw,
  Search,
  LayoutGrid,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDepartments } from "@/store/hooks/useDepartments";
import { ConfirmDeleteAlert } from "@/components/ui/confirm-delete-alert";
import { DepartmentCard, DepartmentModal, DepartmentsEmptyState } from "./fragments";
import { cn } from "@/lib/utils";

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

export default function DepartmentsManagement() {
  const queryClient = useQueryClient();
  const {
    departments,
    isLoading,
    addDepartment,
    isAdding,
    updateDepartment,
    isUpdating,
    deleteDepartment,
    isDeleting,
    refetch,
  } = useDepartments();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [departmentToDelete, setDepartmentToDelete] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleOpenCreateModal = () => {
    setEditingDepartment(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (dept) => {
    setEditingDepartment(dept);
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (payload) => {
    if (editingDepartment) {
      await updateDepartment(payload);
    } else {
      await addDepartment(payload);
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["employees"] }),
      queryClient.invalidateQueries({ queryKey: ["employees-all-for-dept"] }),
      queryClient.invalidateQueries({ queryKey: ["departments"] }),
    ]);
    setIsModalOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!departmentToDelete?._id) return;
    try {
      await deleteDepartment(departmentToDelete._id);
      setDepartmentToDelete(null);
    } catch {
      // Handled in mutation onError
    }
  };

  const handleRefresh = async () => {
    if (!refetch) return;
    setIsRefreshing(true);
    try { await refetch(); } finally { setIsRefreshing(false); }
  };

  // Filtered departments
  const filteredDepartments = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return departments;
    return departments.filter(
      (d) =>
        (d.name || "").toLowerCase().includes(q) ||
        (d.designations || []).some((des) => des.toLowerCase().includes(q))
    );
  }, [departments, searchQuery]);

  // Stats
  const stats = useMemo(() => {
    const total = departments.length;
    const totalMembers = departments.reduce((sum, d) => sum + (d.memberCount || 0), 0);
    const totalDesignations = departments.reduce(
      (sum, d) => sum + (d.designations?.length || 0),
      0
    );
    const emptyDepts = departments.filter((d) => (d.memberCount || 0) === 0).length;
    return { total, totalMembers, totalDesignations, emptyDepts };
  }, [departments]);

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 sm:size-10 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Building2 className="size-4.5 sm:size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                Departments
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                Manage departments and their designations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading || isRefreshing}
              className="h-8 w-8 p-0 rounded-md border-border/60 cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
            </Button>
            <Button
              onClick={handleOpenCreateModal}
              size="sm"
              className="h-8 px-3 rounded-md text-xs font-semibold cursor-pointer shadow-xs bg-primary hover:bg-primary/90 text-white gap-1.5"
            >
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">Add Department</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        {/* ── Stat Cards ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <StatCard
            label="Departments"
            value={stats.total}
            icon={LayoutGrid}
            colorClass="border-slate-500/20 bg-slate-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Total Members"
            value={stats.totalMembers}
            icon={Users}
            colorClass="border-emerald-500/20 bg-emerald-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Designations"
            value={stats.totalDesignations}
            icon={Briefcase}
            colorClass="border-blue-500/20 bg-blue-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Empty Depts"
            value={stats.emptyDepts}
            icon={Building2}
            colorClass="border-amber-500/20 bg-amber-500/5"
            isLoading={isLoading}
          />
        </div>

        {/* ── Search + View Employees ───────────────────────────────────────── */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search departments or designations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8.5 text-xs rounded-md border-border/60 bg-muted/30"
            />
          </div>
          <Link href="/admin/employees" className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="h-8.5 px-3 rounded-md text-xs font-semibold cursor-pointer border-border/60 hover:bg-accent shadow-2xs whitespace-nowrap"
            >
              <Users className="size-3.5 mr-1.5 text-muted-foreground" />
              View Employees
            </Button>
          </Link>
        </div>

        {/* ── Department Cards / Skeleton / Empty ─────────────────────────── */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={`skel-${i}`}
                className="rounded-md border border-border/60 bg-card shadow-2xs space-y-3 p-3.5 animate-pulse"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="size-9 rounded-md" />
                    <Skeleton className="h-4 w-28 rounded" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-md" />
                </div>
                <div className="rounded-md bg-muted/30 p-2.5 space-y-2">
                  <Skeleton className="h-3 w-20 rounded" />
                  <div className="flex gap-1.5">
                    <Skeleton className="h-6 w-24 rounded-md" />
                    <Skeleton className="h-6 w-20 rounded-md" />
                  </div>
                </div>
                <div className="pt-2 border-t border-border/40 flex justify-between">
                  <Skeleton className="h-4 w-20 rounded" />
                  <Skeleton className="h-4 w-20 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredDepartments.length === 0 && searchQuery ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center">
              <Building2 className="size-5 text-muted-foreground/60" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground/80">No departments found</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                No departments match &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
          </div>
        ) : departments.length === 0 ? (
          <DepartmentsEmptyState onOpenCreateModal={handleOpenCreateModal} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredDepartments.map((dept) => (
              <DepartmentCard
                key={dept._id}
                department={dept}
                onEdit={handleOpenEditModal}
                onDelete={(d) => setDepartmentToDelete(d)}
                isDeleting={departmentToDelete?._id === dept._id && isDeleting}
              />
            ))}

            {/* Add new card (only when not filtered) */}
            {!searchQuery && (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="min-h-[120px] sm:min-h-[180px] rounded-md border-2 border-dashed border-border/80 hover:border-primary/50 bg-muted/20 hover:bg-primary/5 p-4 flex flex-col items-center justify-center text-center gap-2 transition-all duration-200 cursor-pointer group"
              >
                <div className="size-9 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Plus className="size-4.5" />
                </div>
                <span className="font-semibold text-xs sm:text-sm text-foreground block">
                  Add New Department
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Edit / Create Modal */}
      <DepartmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        isSubmitting={isAdding || isUpdating}
        editingDepartment={editingDepartment}
      />

      {/* Confirm Delete */}
      <ConfirmDeleteAlert
        isOpen={Boolean(departmentToDelete)}
        onClose={() => setDepartmentToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
        title="Delete Department?"
        description={`Are you sure you want to remove "${departmentToDelete?.name}"? Employees in this department may need to be reassigned.`}
      />
    </div>
  );
}
