"use client";

import React, { useState, useMemo } from "react";
import axios from "axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  Users,
  Search,
  Check,
  Loader2,
  X,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Asset } from "@/components/common/Asset";
import { EmployeeService } from "@/services/frontend/employee";
import useNotification from "@/store/hooks/useNotification";
import { cn } from "@/lib/utils";

function hasTeamLeadAssigned(emp, tlId) {
  if (!tlId) return false;
  if (Array.isArray(emp.teamLeads)) {
    return emp.teamLeads.some((tl) => String(tl?._id || tl) === String(tlId));
  }
  if (emp.teamLead) {
    return String(emp.teamLead?._id || emp.teamLead) === String(tlId);
  }
  return false;
}

function TeamLeadSheetBody({ employee, onClose, onSaved }) {
  const notify = useNotification();
  const queryClient = useQueryClient();

  const tlId = String(employee?._id || "");
  const tlName =
    employee?.name ||
    `${employee?.firstName || ""} ${employee?.lastName || ""}`.trim() ||
    "Employee";

  const { data: allEmployees = [], isLoading: isLoadingEmployees } = useQuery({
    queryKey: ["employees-all-for-tl"],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const res = await EmployeeService.getEmployees({ limit: 500 });
      const payload = res?.data || res || {};
      return Array.isArray(payload.employees) ? payload.employees : [];
    },
  });

  const [isTeamLead, setIsTeamLead] = useState(() =>
    Boolean(employee?.isTeamLead || employee?.role === "TEAM_LEAD")
  );
  const [selectedIds, setSelectedIds] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const initialAssignedIds = useMemo(() => {
    return allEmployees
      .filter((e) => String(e._id) !== tlId && hasTeamLeadAssigned(e, tlId))
      .map((e) => String(e._id));
  }, [allEmployees, tlId]);

  const effectiveSelectedIds = selectedIds !== null ? selectedIds : initialAssignedIds;
  const selectedSet = useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds]);

  const candidates = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allEmployees.filter((e) => {
      if (String(e._id) === tlId) return false;
      if (!q) return true;
      const name = (e.name || `${e.firstName || ""} ${e.lastName || ""}`).toLowerCase();
      return (
        name.includes(q) ||
        (e.employeeId || "").toLowerCase().includes(q) ||
        (e.department || "").toLowerCase().includes(q) ||
        (e.designation || "").toLowerCase().includes(q)
      );
    });
  }, [allEmployees, tlId, searchQuery]);

  const toggleMember = (memberId) => {
    const idStr = String(memberId);
    setSelectedIds((prev) => {
      const base = prev !== null ? prev : initialAssignedIds;
      return base.includes(idStr)
        ? base.filter((id) => id !== idStr)
        : [...base, idStr];
    });
  };

  const handleSelectAllFiltered = () => {
    const merged = new Set(effectiveSelectedIds);
    candidates.forEach((c) => merged.add(String(c._id)));
    setSelectedIds(Array.from(merged));
  };

  const handleClearAll = () => {
    setSelectedIds([]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const res = await axios.patch(`/api/employees/${tlId}/team-lead`, {
        isTeamLead,
        assignedMemberIds: isTeamLead ? effectiveSelectedIds : [],
      });
      notify.success(res?.data?.message || "Team Lead & team updated");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["employees"] }),
        queryClient.invalidateQueries({ queryKey: ["employees-all-for-tl"] }),
      ]);
      await queryClient.refetchQueries({ queryKey: ["employees"] });
      await onSaved?.();
      onClose();
    } catch (err) {
      notify.error(err?.response?.data?.message || "Failed to update Team Lead settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0 w-full">
      <SheetTitle className="sr-only">Team Lead &amp; Team Assignment</SheetTitle>

      {/* Top Employee + TL Toggle Bar */}
      <div className="px-2.5 sm:px-4 pt-[calc(env(safe-area-inset-top,0px)+0.5rem)] pb-2.5 border-b border-border/50 shrink-0">
        <div className="flex items-center justify-between gap-2 p-2 rounded-sm border border-border/60 bg-muted/30">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Asset src={employee?.avatar} name={tlName} className="size-10 rounded-sm shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-bold text-foreground truncate">{tlName}</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {employee?.employeeId || "—"} · {employee?.designation || "Employee"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={isTeamLead}
              onClick={() => setIsTeamLead((prev) => !prev)}
              className="flex items-center gap-2 cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-foreground">
                {isTeamLead ? "TL On" : "Make TL"}
              </span>
              <span
                className={cn(
                  "relative inline-flex h-5.5 w-10 items-center rounded-full border-2 border-transparent transition-colors",
                  isTeamLead ? "bg-primary" : "bg-muted-foreground/30"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-xs transition-transform",
                    isTeamLead ? "translate-x-4.5" : "translate-x-0.5"
                  )}
                />
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="size-8 rounded-sm flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              title="Close"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-2.5 sm:px-4 py-2.5 space-y-2.5 min-w-0">
        {isTeamLead ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Users className="size-3.5 text-primary shrink-0" />
                <span className="text-xs font-bold text-foreground truncate">
                  Team Members ({effectiveSelectedIds.length})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer transition-colors"
                >
                  Select All
                </button>
                {effectiveSelectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="px-2.5 py-1 rounded-sm text-[11px] font-semibold bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search employees to assign..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8.5 pr-8 h-9 text-xs rounded-sm bg-muted/30 border-border/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Checklist */}
            <div className="rounded-sm border border-border/60 divide-y divide-border/40 bg-background overflow-hidden">
              {isLoadingEmployees ? (
                <div className="p-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  <span>Loading employees...</span>
                </div>
              ) : candidates.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No employees found.
                </div>
              ) : (
                candidates.map((member) => {
                  const mName =
                    member.name ||
                    `${member.firstName || ""} ${member.lastName || ""}`.trim() ||
                    "Employee";
                  const isChecked = selectedSet.has(String(member._id));

                  return (
                    <button
                      key={member._id}
                      type="button"
                      onClick={() => toggleMember(member._id)}
                      className={cn(
                        "w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-left transition-colors cursor-pointer",
                        isChecked ? "bg-primary/5" : "hover:bg-muted/40 active:bg-muted/60"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Asset
                          src={member.avatar}
                          name={mName}
                          className="size-8 rounded-sm shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {mName}
                          </p>
                          <p className="text-[10.5px] text-muted-foreground truncate">
                            {member.employeeId} · {member.department || "General"}
                          </p>
                        </div>
                      </div>

                      <div
                        className={cn(
                          "size-5 rounded-sm border flex items-center justify-center shrink-0 transition-colors",
                          isChecked
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-border/80 bg-background"
                        )}
                      >
                        {isChecked && <Check className="size-3.5" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="p-4 rounded-sm border border-border/60 bg-muted/20 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <ShieldCheck className="size-4 text-primary shrink-0" />
              <span>Team Lead Permissions</span>
            </div>
            <p className="text-[11.5px] text-muted-foreground leading-relaxed">
              Toggle <strong>Make TL</strong> above to assign team members and grant access to:
            </p>
            <ul className="text-[11px] text-muted-foreground space-y-1 pl-1">
              <li>• Approve &amp; reject team leave requests</li>
              <li>• View team attendance logs &amp; profiles</li>
              <li>• Salary &amp; payroll remain hidden (Admin only)</li>
            </ul>
          </div>
        )}
      </div>

      {/* Sticky Footer */}
      <div className="px-2.5 sm:px-4 py-2.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.65rem)] border-t border-border/60 bg-background/95 backdrop-blur-xs grid grid-cols-2 gap-2.5 shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSaving}
          className="h-11 rounded-sm text-xs font-semibold cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSaving}
          className="h-11 rounded-sm text-xs font-bold cursor-pointer gap-1.5 shadow-sm"
        >
          {isSaving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <ShieldCheck className="size-3.5" />
          )}
          <span>Save Changes</span>
        </Button>
      </div>
    </form>
  );
}

export default function TeamLeadModal({ isOpen, onClose, employee, onSaved }) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full h-[100dvh] max-w-none sm:max-w-lg p-0 gap-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        {isOpen && employee && (
          <TeamLeadSheetBody
            key={employee._id}
            employee={employee}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
