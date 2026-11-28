"use client";
import { RefreshCw, Mail, Phone, FileText, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { EmployeeFormSheet } from "./fragments";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/global/table";
import Asset from "@/components/common/Asset";
import { useState, useMemo, useCallback } from "react";
import { useEmployees } from "@/store/hooks/useEmployee";
import { ConfirmDeleteAlert } from "@/components/ui/confirm-delete-alert";
import { EMPLOYEE_STATUS_FILTERS, DEFAULT_PAGE_SIZE, EMPLOYEE_EMPTY_STATE, getEmployeeColumns } from "./helpers";
import OfferLetterModal from "./modals/offer-letter-modal";
import PayslipModal from "./modals/payslip-modal";


export default function EmployeeManagement() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [offerLetterEmployee, setOfferLetterEmployee] = useState(null);
  const [payslipEmployee, setPayslipEmployee] = useState(null);

  const { employees, isLoading, isFetching, error, refetch, addEmployee, updateEmployee, deleteEmployee, isDeleting } = useEmployees({
    status: statusFilter,
    search: searchQuery,
  });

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
    }
  };

  const handleDelete = useCallback(async () => {
    if (!employeeToDelete?._id) return;
    try {
      await deleteEmployee(employeeToDelete._id);
      setEmployeeToDelete(null);
    } catch {
    }
  }, [employeeToDelete, deleteEmployee]);

  const columns = useMemo(
    () =>
      getEmployeeColumns({
        onEdit: handleEditEmployee,
        onDelete: setEmployeeToDelete,
        onOfferLetter: setOfferLetterEmployee,
        onPayslip: setPayslipEmployee,
      }),
    [handleEditEmployee]
  );

  return (
    <div className="flex flex-col m-0 sm:m-4 space-y-4 sm:space-y-6 min-w-0 pb-3 sm:pb-6"> 
      <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs min-w-0">
        <DataTable
          title="Employee Directory"
          subtitle="View, search, and manage all employees in your organization"
          hideTitleOnMobile
          columns={columns}
          data={employees}
          isLoading={isLoading}
          error={error}
          searchable
          searchPlaceholder="Search employees by name, email, ID, or designation..."
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filterTabs={EMPLOYEE_STATUS_FILTERS}
          activeFilterTab={statusFilter}
          onFilterTabChange={setStatusFilter}
          searchActions={
            refetch ? (
              <Button
                variant="outline"
                size="icon"
                onClick={() => refetch()}
                disabled={isFetching}
                className="size-8.5 rounded-md border-border/60 shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
                title="Refresh employee list"
              >
                <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin text-primary" : ""}`} />
              </Button>
            ) : null
          }
          pagination
          pageSize={DEFAULT_PAGE_SIZE}
          emptyState={EMPLOYEE_EMPTY_STATE}
          onRowClick={(row) => router.push(`/admin/employees/${row._id}`)}
          rowClassName="cursor-pointer hover:bg-muted/30 transition-colors"
          renderMobileCard={(row) => {
            const empName =
              row.name || `${row.firstName || ""} ${row.lastName || ""}`.trim() || "Employee";
            const status = row.status || "Active";
            const statusStyle =
              status === "Active"
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                : status === "Probation"
                ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20"
                : status === "On Leave"
                ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20"
                : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20";

            return (
              <div
                onClick={() => router.push(`/admin/employees/${row._id}`)}
                className="p-3.5 bg-gray-50 rounded-md border border-border/60 bg-card hover:border-primary/40 transition-colors space-y-2.5 cursor-pointer"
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
                        {[row.employeeId, row.designation, row.department].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-sm border text-[10px] font-semibold ${statusStyle}`}
                  >
                    {status}
                  </span>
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

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleEditEmployee(row)}
                      className="size-7 rounded-md border border-border/70 bg-background hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Edit Employee"
                    >
                      <Pencil className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayslipEmployee(row)}
                      className="h-7 px-2 rounded-md border border-border/70 bg-background hover:bg-muted inline-flex items-center gap-1 text-[11px] font-semibold text-foreground cursor-pointer"
                      title="Payslip"
                    >
                      <FileText className="size-3 text-primary" />
                      <span>Payslip</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          }}
        />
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
          employeeToDelete?.name || `${employeeToDelete?.firstName || ""} ${employeeToDelete?.lastName || ""}`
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
    </div>
  );
}
