"use client";

import React, { useState, useMemo } from "react";
import {
  RefreshCw,
  Mail,
  Phone,
  ChevronRight,
  Users,
  CheckCircle2,
  CalendarOff,
  Clock,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import DataTable from "@/components/global/table";
import Asset from "@/components/common/Asset";
import { EmployeeStatusBadge } from "@/components/pages/admin/employees/helpers/badges";
import { useEmployees } from "@/store/hooks/useEmployee";
import { useDepartments } from "@/store/hooks/useDepartments";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  DEPARTMENTS,
  DEFAULT_PAGE_SIZE,
  EMPLOYEE_EMPTY_STATE,
  getEmployeeColumns,
} from "@/components/pages/admin/employees/helpers";

export default function TeamDirectoryView() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { departments: dbDepartments = [] } = useDepartments();
  const availableDepts =
    dbDepartments.length > 0 ? dbDepartments.map((d) => d.name) : DEPARTMENTS;

  const { employees, isLoading, isFetching, error, refetch } = useEmployees({
    status: "all",
    department: departmentFilter,
    search: searchQuery,
  });

  const stats = useMemo(() => {
    return {
      total: employees.length,
      active: employees.filter((e) => (e.status || "Active") === "Active").length,
      onLeave: employees.filter((e) => e.status === "On Leave").length,
      probation: employees.filter((e) => e.status === "Probation").length,
      inactive: employees.filter(
        (e) => e.status === "Inactive" || e.status === "Terminated"
      ).length,
    };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    if (statusFilter === "all") return employees;
    return employees.filter((e) => (e.status || "Active") === statusFilter);
  }, [employees, statusFilter]);

  const filterTabs = [
    { value: "all", label: "All", count: stats.total },
    { value: "Active", label: "Active", count: stats.active },
    { value: "Probation", label: "Probation", count: stats.probation },
    { value: "On Leave", label: "On Leave", count: stats.onLeave },
    { value: "Inactive", label: "Inactive", count: stats.inactive },
  ];

  const columns = useMemo(
    () => getEmployeeColumns({ basePath: "/employee/team", allowEdit: false }),
    []
  );

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">
        {/* Header matching Salary Advance */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Users className="size-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-foreground tracking-tight truncate">
                My Team
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                View &amp; track your assigned team members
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
              title="Refresh team"
            >
              <RefreshCw
                className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`}
              />
            </Button>

            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="h-8.5 px-2.5 sm:px-3 text-xs rounded-md bg-muted/40 border-border/60 gap-1.5 whitespace-nowrap cursor-pointer max-w-[140px] sm:max-w-[170px]">
                <SelectValue placeholder="All Depts" className="truncate">
                  {departmentFilter === "all" ? "All Depts" : departmentFilter}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[150px] p-1">
                <SelectItem value="all" className="text-xs cursor-pointer">
                  All Depts
                </SelectItem>
                {availableDepts.map((dept) => (
                  <SelectItem key={dept} value={dept} className="text-xs cursor-pointer">
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 4 Tinted Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-md border border-border/60 bg-slate-50/80 dark:bg-zinc-800/40 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Team Size</p>
              <p className="text-lg sm:text-xl font-extrabold text-foreground mt-1">
                {stats.total}
              </p>
            </div>
            <Users className="size-4 text-muted-foreground/70 shrink-0" />
          </div>

          <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Active</p>
              <p className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {stats.active}
              </p>
            </div>
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
          </div>

          <div className="rounded-md border border-amber-500/20 bg-amber-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">On Leave</p>
              <p className="text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {stats.onLeave}
              </p>
            </div>
            <CalendarOff className="size-4 text-amber-500 shrink-0" />
          </div>

          <div className="rounded-md border border-purple-500/20 bg-purple-500/5 p-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Probation</p>
              <p className="text-lg sm:text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">
                {stats.probation}
              </p>
            </div>
            <Clock className="size-4 text-purple-500 shrink-0" />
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
            placeholder="Search team members by name, email, ID, or designation..."
            className="h-9.5 pl-9 rounded-md text-xs sm:text-sm"
          />
        </div>

        {/* Mobile Cards List (no nested DataTable double border) */}
        <div className="sm:hidden space-y-2.5">
          {isLoading ? (
            [1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-md" />)
          ) : filteredEmployees.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-border/60 rounded-md space-y-1.5">
              <Users className="size-7 text-muted-foreground/50 mx-auto" />
              <p className="text-sm font-semibold text-foreground">No team members found</p>
              <p className="text-xs text-muted-foreground">
                Try adjusting your search or status filter.
              </p>
            </div>
          ) : (
            filteredEmployees.map((row) => {
              const empName =
                row.name || `${row.firstName || ""} ${row.lastName || ""}`.trim() || "Employee";
              return (
                <div
                  key={row._id}
                  onClick={() => router.push(`/employee/team/${row._id}`)}
                  className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 hover:border-primary/40 active:scale-[0.99] transition-all space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Asset
                        src={row.avatar}
                        name={empName}
                        className="size-10 rounded-md shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-foreground truncate">{empName}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {[row.designation, row.department].filter(Boolean).join(" · ") ||
                            row.employeeId}
                        </p>
                      </div>
                    </div>
                    <EmployeeStatusBadge status={row.status || "Active"} />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {row.email && (
                        <span className="inline-flex items-center gap-1 min-w-0 truncate">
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
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground/70 shrink-0" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block">
          <DataTable
            columns={columns}
            data={filteredEmployees}
            isLoading={isLoading}
            error={error}
            pagination
            pageSize={DEFAULT_PAGE_SIZE}
            emptyState={EMPLOYEE_EMPTY_STATE}
            onRowClick={(row) => router.push(`/employee/team/${row._id}`)}
            rowClassName="cursor-pointer hover:bg-muted/30 transition-colors"
          />
        </div>
      </div>
    </div>
  );
}
