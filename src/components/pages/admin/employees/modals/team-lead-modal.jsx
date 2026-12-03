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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

function TeamLeadModalBody({ employee, onClose }) {
  const notify = useNotification();
  const queryClient = useQueryClient();

  const tlId = String(employee?._id || "");
  const tlName =
    employee?.name ||
    `${employee?.firstName || ""} ${employee?.lastName || ""}`.trim() ||
    "Employee";

  const { data: allEmployees = [], isLoading: isLoadingEmployees } = useQuery({
    queryKey: ["employees-all-for-tl"],
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await EmployeeService.getEmployees({ limit: 500 });
      const payload = res?.data || res || {};
      return Array.isArray(payload.employees) ? payload.employees : [];
    },
  });

  const [isTeamLead, setIsTeamLead] = useState(() =>
    Boolean(employee?.isTeamLead || employee?.role === "TEAM_LEAD")
  );
  const [selectedIds, setSelectedIds] = useState(null); // null = derive from loaded employees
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
      onClose();
    } catch (err) {
      notify.error(err?.response?.data?.message || "Failed to update Team Lead settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col max-h-[85vh]">
      <DialogHeader className="pb-3 border-b border-border/60">
        <div className="flex items-center gap-3 pr-6">
          <div className="size-9 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="size-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-sm sm:text-base font-bold leading-tight">
              Team Lead &amp; Team Assignment
            </DialogTitle>
            <DialogDescription className="text-[11px] text-muted-foreground truncate mt-0.5">
              Designate {tlName} as Team Lead and assign team members
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto py-3.5 space-y-4">
        {/* Employee Card + TL Toggle */}
        <div className="flex items-center justify-between gap-3 p-3 rounded-md border border-border/60 bg-muted/20">
          <div className="flex items-center gap-2.5 min-w-0">
            <Asset src={employee?.avatar} name={tlName} className="size-9 rounded-md shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">{tlName}</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {employee?.employeeId || "—"} · {employee?.designation || "Employee"}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isTeamLead}
            onClick={() => setIsTeamLead((prev) => !prev)}
            className="flex items-center gap-2 cursor-pointer shrink-0"
          >
            <span className="text-xs font-semibold text-foreground">
              {isTeamLead ? "Team Lead" : "Make TL"}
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
        </div>

        {/* Team Member Assignment List */}
        {isTeamLead ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Users className="size-3.5 text-primary" />
                <span className="text-xs font-bold text-foreground">
                  Assign Team Members ({effectiveSelectedIds.length})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="px-2 py-0.5 rounded text-[11px] font-semibold bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer"
                >
                  Select All
                </button>
                {effectiveSelectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="px-2 py-0.5 rounded text-[11px] font-semibold bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search employees to assign..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8.5 text-xs rounded-md"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            {/* Checklist */}
            <div className="max-h-60 overflow-y-auto rounded-md border border-border/60 divide-y divide-border/40 bg-background">
              {isLoadingEmployees ? (
                <div className="p-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  <span>Loading employees...</span>
                </div>
              ) : candidates.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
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
                        "w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors cursor-pointer",
                        isChecked ? "bg-primary/5" : "hover:bg-muted/40"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Asset
                          src={member.avatar}
                          name={mName}
                          className="size-7.5 rounded-md shrink-0"
                        />
                        <div className="min-w-0">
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
                          "size-4.5 rounded border flex items-center justify-center shrink-0 transition-colors",
                          isChecked
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-border/80 bg-background"
                        )}
                      >
                        {isChecked && <Check className="size-3" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-md border border-amber-500/20 bg-amber-500/5 text-[11px] text-amber-700 dark:text-amber-300">
            Enable <strong>Team Lead</strong> above to assign team members and grant access to
            team leaves and team attendance logs.
          </div>
        )}
      </div>

      <DialogFooter className="pt-3 border-t border-border/60 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSaving}
          className="h-9 rounded-md text-xs font-semibold cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSaving}
          className="h-9 rounded-md text-xs font-semibold cursor-pointer gap-1.5"
        >
          {isSaving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <ShieldCheck className="size-3.5" />
          )}
          <span>Save Team Lead</span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function TeamLeadModal({ isOpen, onClose, employee }) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-md p-4 sm:p-5">
        {isOpen && employee && (
          <TeamLeadModalBody key={employee._id} employee={employee} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}
