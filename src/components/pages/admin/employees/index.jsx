"use client";
import { useState, useMemo, useCallback } from "react";
import {
  RefreshCw,
  Mail,
  Phone,
  FileText,
  Pencil,
  Users,
  UserCheck,
  Clock,
  CalendarOff,
  Search,
  X,
  Plus,
  FileX,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { EmployeeFormSheet } from "./fragments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import DataTable from "@/components/global/table";
import Asset from "@/components/common/Asset";
import { useEmployees } from "@/store/hooks/useEmployee";
import { ConfirmDeleteAlert } from "@/components/ui/confirm-delete-alert";
import {
  EMPLOYEE_STATUS_FILTERS,
  DEFAULT_PAGE_SIZE,
  EMPLOYEE_EMPTY_STATE,
  getEmployeeColumns,
} from "./helpers";
import { EmployeeStatusSelect, TeamLeadBadge } from "./helpers/badges";
import OfferLetterModal from "./modals/offer-letter-modal";
import PayslipModal from "./modals/payslip-modal";
import TeamLeadModal from "./modals/team-lead-modal";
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
      {typeof tab.count === "number" && tab.count > 0 && (
        <span
          className={cn(
            "text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none",
            isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          )}
        >
          {tab.count}
        </span>
      )}
    </button>
  );
}

export default function EmployeeManagement() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [offerLetterEmployee, setOfferLetterEmployee] = useState(null);
  const [payslipEmployee, setPayslipEmployee] = useState(null);
  const [teamLeadEmployee, setTeamLeadEmployee] = useState(null);

  const {
    employees,
    stats,
    isLoading,
    isFetching,
    error,
    refetch,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    isDeleting,
  } = useEmployees({
    status: statusFilter,
    search: searchQuery,
  });

  const handleOpenAddModal = () => {
    setEditingEmployee(null);
    setIsSheetOpen(true);
  };

  const handleEditEmployee = useCallback((emp) => {
    setEditingEmployee(emp);
    setIsSheetOpen(true);
  }, []);

  const handleSaveEmployee = async (data) => {
    try {
      if (editingEmployee?._id) {
        await updateEmployee({ id: editingEmployee._id, data });
      } else {
        await addEmployee(data);
      }
      setIsSheetOpen(false);
      setEditingEmployee(null);
    } catch {
      // Handled by hook notifications
    }
  };

  const handleDelete = useCallback(async () => {
    if (!employeeToDelete?._id) return;
    try {
      await deleteEmployee(employeeToDelete._id);
      setEmployeeToDelete(null);
    } catch {
      // Handled by hook notifications
    }
  }, [employeeToDelete, deleteEmployee]);

  const handleStatusChange = useCallback(
    async (emp, nextStatus) => {
      if (!emp?._id || !nextStatus || nextStatus === emp.status) return;
      try {
        await updateEmployee({ id: emp._id, data: { status: nextStatus } });
      } catch {
        // Handled by hook notifications
      }
    },
    [updateEmployee]
  );

  const filterTabs = useMemo(() => {
    const countMap = {
      all: stats?.total,
      team_leads: stats?.teamLeads,
      Active: stats?.active,
      Probation: stats?.probation,
      "On Leave": stats?.onLeave,
    };
    return EMPLOYEE_STATUS_FILTERS.map((f) => ({
      ...f,
      count: countMap[f.value],
    }));
  }, [stats]);

  const columns = useMemo(
    () =>
      getEmployeeColumns({
        onEdit: handleEditEmployee,
        onDelete: setEmployeeToDelete,
        onOfferLetter: setOfferLetterEmployee,
        onPayslip: setPayslipEmployee,
        onManageTeamLead: setTeamLeadEmployee,
        onStatusChange: handleStatusChange,
      }),
    [handleEditEmployee, handleStatusChange]
  );

  // ─── Mobile Cards ──────────────────────────────────────────────────────────
  const renderMobileCards = () => {
    if (isLoading) {
      return Array.from({ length: 4 }).map((_, i) => (
        <div
          key={`skel-${i}`}
          className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-10 rounded-md" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-28 rounded" />
                <Skeleton className="h-2.5 w-36 rounded" />
              </div>
            </div>
            <Skeleton className="h-6 w-20 rounded-md" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border/40">
            <Skeleton className="h-3 w-40 rounded" />
            <div className="flex gap-1">
              <Skeleton className="size-7 rounded-md" />
              <Skeleton className="h-7 w-16 rounded-md" />
            </div>
          </div>
        </div>
      ));
    }

    if (employees.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center">
            <FileX className="size-5 text-muted-foreground/60" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground/80">
              {EMPLOYEE_EMPTY_STATE.title}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {EMPLOYEE_EMPTY_STATE.description}
            </p>
          </div>
        </div>
      );
    }

    return employees.map((row) => {
      const empName =
        row.name || `${row.firstName || ""} ${row.lastName || ""}`.trim() || "Employee";
      const status = row.status || "Active";
      const isTL = Boolean(row.isTeamLead || row.role === "TEAM_LEAD");
      const leads = Array.isArray(row.teamLeads) && row.teamLeads.length > 0
        ? row.teamLeads
        : row.teamLead
          ? [row.teamLead]
          : [];
      const leadNames = leads
        .map((tl) => tl.name || `${tl.firstName || ""} ${tl.lastName || ""}`.trim())
        .filter(Boolean);

      return (
        <div
          key={row._id}
          onClick={() => router.push(`/admin/employees/${row._id}`)}
          className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 hover:border-primary/40 transition-colors space-y-2.5 cursor-pointer"
        >
          {/* Row 1: Avatar, Name & Status */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <Asset src={row.avatar} name={empName} className="size-10 rounded-md shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{empName}</p>
                  {isTL && <TeamLeadBadge />}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  {[row.employeeId, row.designation, row.department].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>

            <div onClick={(e) => e.stopPropagation()} className="shrink-0">
              <EmployeeStatusSelect
                status={status}
                compact
                onChange={(nextStatus) => handleStatusChange(row, nextStatus)}
              />
            </div>
          </div>

          {/* Row 2: Contact & Reporting Info */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            {row.email && (
              <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
                <Mail className="size-3 shrink-0 opacity-70" />
                <span className="truncate">{row.email}</span>
              </span>
            )}
            {row.phone && (
              <span className="inline-flex items-center gap-1 shrink-0 font-mono">
                <Phone className="size-3 shrink-0 opacity-70" />
                <span>{row.phone}</span>
              </span>
            )}
            {isTL ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-700 dark:text-violet-300 font-semibold text-[10.5px]">
                Manages {row.managedCount || 0} {(row.managedCount || 0) === 1 ? "member" : "members"}
              </span>
            ) : leadNames.length > 0 ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-muted text-foreground/80 font-medium text-[10.5px] truncate max-w-full">
                Reports to: {leadNames.join(", ")}
              </span>
            ) : null}
          </div>

          {/* Row 3: Action Strip */}
          <div
            className="grid grid-cols-3 gap-2 pt-2 border-t border-border/40"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTeamLeadEmployee(row)}
              className={cn(
                "h-8 px-2 rounded-md border inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors",
                isTL
                  ? "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300"
                  : "border-border/70 bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground"
              )}
              title="Make TL & Assign Team"
            >
              <ShieldCheck className="size-3.5 shrink-0" />
              <span>{isTL ? "Team" : "Make TL"}</span>
            </button>
            <button
              type="button"
              onClick={() => handleEditEmployee(row)}
              className="h-8 px-2 rounded-md border border-border/70 bg-muted/30 hover:bg-muted inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-foreground cursor-pointer transition-colors"
              title="Edit Employee"
            >
              <Pencil className="size-3 shrink-0 text-muted-foreground" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setPayslipEmployee(row)}
              className="h-8 px-2 rounded-md border border-border/70 bg-muted/30 hover:bg-muted inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-foreground cursor-pointer transition-colors"
              title="Payslip"
            >
              <FileText className="size-3.5 shrink-0 text-primary" />
              <span>Payslip</span>
            </button>
          </div>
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
              <Users className="size-4.5 sm:size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                Employee Directory
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                View, search, and manage all employees in your organization
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {refetch && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="h-8 w-8 p-0 rounded-md border-border/60 cursor-pointer"
                title="Refresh employee list"
              >
                <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
              </Button>
            )}
            <Button
              onClick={handleOpenAddModal}
              size="sm"
              className="h-8 px-3 rounded-md text-xs font-semibold cursor-pointer shadow-xs bg-primary hover:bg-primary/90 text-white gap-1.5"
            >
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">Add Employee</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        {/* ── Stat Cards ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <StatCard
            label="Total Employees"
            value={stats?.total}
            icon={Users}
            colorClass="border-slate-500/20 bg-slate-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Active"
            value={stats?.active}
            icon={UserCheck}
            colorClass="border-emerald-500/20 bg-emerald-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="Probation"
            value={stats?.probation}
            icon={Clock}
            colorClass="border-amber-500/20 bg-amber-500/5"
            isLoading={isLoading}
          />
          <StatCard
            label="On Leave"
            value={stats?.onLeave}
            icon={CalendarOff}
            colorClass="border-blue-500/20 bg-blue-500/5"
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
            placeholder="Search employees by name, email, ID, or designation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8.5 text-xs rounded-md border-border/60 bg-muted/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted cursor-pointer"
            >
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* ── Error State ──────────────────────────────────────────────────── */}
        {error && (
          <p className="text-xs text-rose-600 text-center py-2">
            Failed to load employees. Please refresh.
          </p>
        )}

        {/* ── Mobile Cards ─────────────────────────────────────────────────── */}
        <div className="sm:hidden space-y-2.5">{renderMobileCards()}</div>

        {/* ── Desktop Table ────────────────────────────────────────────────── */}
        <div className="hidden sm:block">
          <DataTable
            columns={columns}
            data={employees}
            isLoading={isLoading}
            pagination
            pageSize={DEFAULT_PAGE_SIZE}
            emptyState={EMPLOYEE_EMPTY_STATE}
            onRowClick={(row) => router.push(`/admin/employees/${row._id}`)}
            rowClassName="cursor-pointer hover:bg-muted/30 transition-colors"
          />
        </div>
      </div>

      <EmployeeFormSheet
        isOpen={isSheetOpen}
        onClose={() => {
          setIsSheetOpen(false);
          setEditingEmployee(null);
        }}
        employee={editingEmployee}
        onSave={handleSaveEmployee}
        isLoading={isLoading}
      />

      <ConfirmDeleteAlert
        isOpen={Boolean(employeeToDelete)}
        onClose={() => setEmployeeToDelete(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title="Remove Employee?"
        description={`Are you sure you want to permanently remove ${
          employeeToDelete?.name ||
          `${employeeToDelete?.firstName || ""} ${employeeToDelete?.lastName || ""}`
        } from the organization? This action cannot be undone.`}
      />

      <OfferLetterModal
        isOpen={Boolean(offerLetterEmployee)}
        onClose={() => setOfferLetterEmployee(null)}
        employee={offerLetterEmployee}
      />

      <PayslipModal
        isOpen={Boolean(payslipEmployee)}
        onClose={() => setPayslipEmployee(null)}
        employee={payslipEmployee}
      />

      <TeamLeadModal
        isOpen={Boolean(teamLeadEmployee)}
        onClose={() => setTeamLeadEmployee(null)}
        employee={teamLeadEmployee}
        onSaved={refetch}
      />
    </div>
  );
}
