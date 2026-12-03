import React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Asset } from "@/components/common/Asset";
import { MoreHorizontal, Edit, Trash2, Mail, Phone, Landmark, Eye, FileText, Calculator, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmployeeStatusBadge, EmployeeStatusSelect, DepartmentBadge, EmploymentTypeBadge, TeamLeadBadge } from "./badges";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export const getEmployeeColumns = ({ onEdit, onDelete, onOfferLetter, onPayslip, onManageTeamLead, onStatusChange, basePath = "/admin/employees", allowEdit = true }) => [
  {
    key: "employee",
    header: "Employee",
    sortable: true,
    render: (row) => (
      <Link
        href={`${basePath}/${row._id}`}
        className="flex items-center gap-3 min-w-0 sm:min-w-[200px] max-w-full group/emp hover:opacity-95"
      >
        <Asset
          src={row.avatar}
          name={row.name || `${row.firstName} ${row.lastName}`}
          className="size-9 rounded-full border border-border/60 shrink-0 shadow-2xs group-hover/emp:ring-2 group-hover/emp:ring-primary/40 transition-all"
        />
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-semibold text-xs text-foreground group-hover/emp:text-primary transition-colors truncate block">
              {row.name || `${row.firstName} ${row.lastName}`}
            </span>
            {(row.isTeamLead || row.role === "TEAM_LEAD") && <TeamLeadBadge />}
          </div>
          <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 min-w-0">
            <Mail className="size-2.5 shrink-0 opacity-60" />
            <span className="truncate">{row.email}</span>
          </span>
        </div>
      </Link>
    ),
  },
  {
    key: "employeeId",
    header: "Emp ID",
    sortable: true,
    render: (row) => (
      <Link
        href={`${basePath}/${row._id}`}
        className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-muted/60 text-muted-foreground border border-border/50 truncate max-w-full inline-block hover:bg-muted hover:text-foreground hover:border-primary/40 transition-colors"
      >
        {row.employeeId || "—"}
      </Link>
    ),
  },
  {
    key: "department",
    header: "Department & Role",
    sortable: true,
    render: (row) => (
      <div className="flex flex-col gap-0.5 min-w-0 sm:min-w-[140px] max-w-full">
        <span className="font-medium text-xs text-foreground truncate block">
          {row.designation || "—"}
        </span>
        <div className="mt-0.5 min-w-0 max-w-full">
          <DepartmentBadge department={row.department} />
        </div>
      </div>
    ),
  },
  {
    key: "teamReporting",
    header: "Team / Reporting",
    render: (row) => {
      const isTL = Boolean(row.isTeamLead || row.role === "TEAM_LEAD");
      const managedMembers = Array.isArray(row.managedMembers) ? row.managedMembers : [];
      const managedCount = Number(row.managedCount ?? managedMembers.length) || 0;
      const leads = Array.isArray(row.teamLeads) && row.teamLeads.length > 0
        ? row.teamLeads
        : row.teamLead
          ? [row.teamLead]
          : [];
      const leadNames = leads
        .map((tl) => tl.name || `${tl.firstName || ""} ${tl.lastName || ""}`.trim())
        .filter(Boolean);

      if (isTL) {
        const preview = managedMembers
          .slice(0, 2)
          .map((m) => m.name.split(" ")[0])
          .join(", ");
        const extra = managedCount > 2 ? ` +${managedCount - 2}` : "";
        const fullTitle = managedMembers.map((m) => m.name).join(", ");

        return (
          <div
            className="flex flex-col gap-1 min-w-0 max-w-[200px]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onManageTeamLead?.(row)}
              title={fullTitle || "Click to assign team members"}
              className="inline-flex items-center gap-1.5 w-fit px-2 py-0.5 rounded-md text-[11px] font-semibold bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20 hover:bg-violet-500/20 transition-colors cursor-pointer"
            >
              <Users className="size-3 shrink-0" />
              <span>
                Manages {managedCount} {managedCount === 1 ? "member" : "members"}
              </span>
            </button>
            {managedCount > 0 ? (
              <span className="text-[10.5px] text-muted-foreground truncate" title={fullTitle}>
                Team: {preview}{extra}
              </span>
            ) : (
              <span className="text-[10.5px] text-muted-foreground/70 italic">
                No members assigned
              </span>
            )}
            {leadNames.length > 0 && (
              <span className="text-[10px] text-muted-foreground/80 truncate" title={`Reports to: ${leadNames.join(", ")}`}>
                Reports to: {leadNames.join(", ")}
              </span>
            )}
          </div>
        );
      }

      if (leadNames.length > 0) {
        return (
          <div className="flex flex-col gap-0.5 min-w-0 max-w-[180px]">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Reports to
            </span>
            <span
              className="text-xs font-medium text-foreground truncate"
              title={leadNames.join(", ")}
            >
              {leadNames.join(", ")}
            </span>
          </div>
        );
      }

      return <span className="text-xs text-muted-foreground/60">—</span>;
    },
  },
  {
    key: "employmentType",
    header: "Type",
    sortable: true,
    render: (row) => <EmploymentTypeBadge type={row.employmentType || "Full-Time"} />,
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    render: (row) =>
      onStatusChange ? (
        <EmployeeStatusSelect
          status={row.status || "Active"}
          onChange={(nextStatus) => onStatusChange(row, nextStatus)}
        />
      ) : (
        <EmployeeStatusBadge status={row.status || "Active"} />
      ),
  },
  ...(allowEdit
    ? [
        {
          key: "bankDetails",
          header: "Bank Details",
          render: (row) => {
            const bank = row.bankDetails;
            const hasBank = Boolean(bank?.accountNumber || bank?.bankName || bank?.ifscCode);
            if (!hasBank) {
              return <span className="text-xs text-muted-foreground/60 italic">—</span>;
            }
            const last4 = bank.accountNumber ? bank.accountNumber.slice(-4) : "";
            return (
              <div className="flex flex-col gap-0.5 min-w-0 sm:min-w-[140px] max-w-full">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Landmark className="size-3 text-muted-foreground shrink-0" />
                  <span className="font-medium text-xs text-foreground truncate block flex-1">
                    {bank.bankName || "Bank Account"}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground truncate pl-4.5 block">
                  {last4 ? `A/C ••••${last4}` : ""}
                  {bank.ifscCode ? (last4 ? ` · ${bank.ifscCode}` : bank.ifscCode) : ""}
                </span>
              </div>
            );
          },
        },
      ]
    : []),
  {
    key: "joiningDate",
    header: "Joining Date",
    sortable: true,
    render: (row) => {
      if (!row.joiningDate) return "—";
      try {
        return (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {format(new Date(row.joiningDate), "MMM dd, yyyy")}
          </span>
        );
      } catch {
        return "—";
      }
    },
  },
  {
    key: "phone",
    header: "Phone",
    render: (row) => (
      <span className="text-xs text-muted-foreground flex items-center gap-1 min-w-0 max-w-full">
        <Phone className="size-2.5 opacity-60 shrink-0" />
        <span className="truncate">{row.phone || "—"}</span>
      </span>
    ),
  },
  {
    key: "actions",
    header: "",
    align: "right",
    render: (row) => (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="size-8 p-0 text-muted-foreground hover:text-foreground cursor-pointer rounded-md"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48 rounded-md p-1 shadow-lg">
          <DropdownMenuItem
            render={
              <Link
                href={`${basePath}/${row._id}`}
                className="flex items-center gap-2 cursor-pointer text-xs font-medium py-1.5 w-full"
              >
                <Eye className="size-3.5 text-primary" />
                <span>View Full Details</span>
              </Link>
            }
          />
          {onOfferLetter && (
            <DropdownMenuItem
              onClick={() => onOfferLetter?.(row)}
              className="flex items-center gap-2 cursor-pointer text-xs font-medium py-1.5 text-blue-600 dark:text-blue-400"
            >
              <FileText className="size-3.5" />
              <span>Offer Letter</span>
            </DropdownMenuItem>
          )}
          {onPayslip && (
            <DropdownMenuItem
              onClick={() => onPayslip?.(row)}
              className="flex items-center gap-2 cursor-pointer text-xs font-medium py-1.5 text-indigo-600 dark:text-indigo-400"
            >
              <Calculator className="size-3.5" />
              <span>Generate Payslip</span>
            </DropdownMenuItem>
          )}
          {allowEdit && (
            <>
              {onManageTeamLead && (
                <DropdownMenuItem
                  onClick={() => onManageTeamLead?.(row)}
                  className="flex items-center gap-2 cursor-pointer text-xs font-medium py-1.5 text-emerald-600 dark:text-emerald-400"
                >
                  <ShieldCheck className="size-3.5" />
                  <span>
                    {row.isTeamLead || row.role === "TEAM_LEAD"
                      ? "Manage Team (TL)"
                      : "Make TL & Assign Team"}
                  </span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => onEdit?.(row)}
                className="flex items-center gap-2 cursor-pointer text-xs font-medium py-1.5"
              >
                <Edit className="size-3.5 text-muted-foreground" />
                <span>Edit Profile</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem
                onClick={() => onDelete?.(row)}
                className="flex items-center gap-2 cursor-pointer text-xs font-medium text-destructive hover:bg-destructive/10 py-1.5"
              >
                <Trash2 className="size-3.5" />
                <span>Delete</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
];
