"use client";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Asset } from "@/components/common/Asset";
import { EmployeeService } from "@/services/frontend/employee";
import { DEPARTMENT_SUGGESTIONS } from "../constants";
import { X, Plus, Sparkles, Loader2, Users, Search, Check } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

function DepartmentModalInner({
  onClose,
  onSubmit,
  isSubmitting = false,
  editingDepartment = null,
}) {
  const [departmentName, setDepartmentName] = useState(() => editingDepartment?.name || "");
  const [designations, setDesignations] = useState(() => editingDepartment?.designations || []);
  const [currentDesignationInput, setCurrentDesignationInput] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [error, setError] = useState("");

  const { data: allEmployees = [], isLoading: isLoadingEmployees } = useQuery({
    queryKey: ["employees-all-for-dept"],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const res = await EmployeeService.getEmployees({ limit: 500 });
      const payload = res?.data || res || {};
      return Array.isArray(payload.employees) ? payload.employees : [];
    },
  });

  const initialAssignedIds = useMemo(() => {
    if (!editingDepartment?.name) return [];
    const target = editingDepartment.name.trim().toLowerCase();
    return allEmployees
      .filter((e) => (e.department || "").trim().toLowerCase() === target)
      .map((e) => String(e._id));
  }, [allEmployees, editingDepartment]);

  const effectiveSelectedIds =
    selectedMemberIds !== null ? selectedMemberIds : initialAssignedIds;
  const selectedSet = useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds]);

  const filteredEmployees = useMemo(() => {
    const q = memberSearch.toLowerCase().trim();
    const list = !q
      ? allEmployees
      : allEmployees.filter((e) => {
          const name = (e.name || `${e.firstName || ""} ${e.lastName || ""}`).toLowerCase();
          return (
            name.includes(q) ||
            (e.employeeId || "").toLowerCase().includes(q) ||
            (e.department || "").toLowerCase().includes(q) ||
            (e.designation || "").toLowerCase().includes(q)
          );
        });
    // Show assigned/checked employees first for quick visibility
    return [...list].sort((a, b) => {
      const aSel = selectedSet.has(String(a._id)) ? 0 : 1;
      const bSel = selectedSet.has(String(b._id)) ? 0 : 1;
      return aSel - bSel;
    });
  }, [allEmployees, memberSearch, selectedSet]);

  const toggleMember = (empId) => {
    const idStr = String(empId);
    setSelectedMemberIds((prev) => {
      const base = prev !== null ? prev : initialAssignedIds;
      return base.includes(idStr) ? base.filter((id) => id !== idStr) : [...base, idStr];
    });
  };

  const handleSelectAllFiltered = () => {
    const merged = new Set(effectiveSelectedIds);
    filteredEmployees.forEach((e) => merged.add(String(e._id)));
    setSelectedMemberIds(Array.from(merged));
  };

  const handleClearMembers = () => {
    setSelectedMemberIds([]);
  };

  const handleAddTag = (tagToAdd) => {
    const trimmed = (tagToAdd || currentDesignationInput).trim();
    if (!trimmed) return;

    if (designations.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Designation "${trimmed}" already added.`);
      return;
    }

    setDesignations((prev) => [...prev, trimmed]);
    setCurrentDesignationInput("");
    setError("");
  };

  const handleRemoveTag = (tagToRemove) => {
    setDesignations((prev) => prev.filter((d) => d !== tagToRemove));
  };

  const handleSelectSuggestion = (suggestion) => {
    setDepartmentName(suggestion.name);
    const merged = [
      ...designations,
      ...suggestion.designations.filter(
        (sd) => !designations.some((d) => d.toLowerCase() === sd.toLowerCase())
      ),
    ];
    setDesignations(merged);
    setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!departmentName.trim()) {
      setError("Department name is required.");
      return;
    }

    const finalDesignations = [...designations];
    const pending = currentDesignationInput.trim();
    if (pending && !finalDesignations.some((d) => d.toLowerCase() === pending.toLowerCase())) {
      finalDesignations.push(pending);
    }

    onSubmit({
      departmentId: editingDepartment?._id,
      name: departmentName.trim(),
      designations: finalDesignations,
      assignedEmployeeIds: effectiveSelectedIds,
    });
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        <SheetHeader className="px-3.5 sm:px-5 py-3 pr-12 border-b border-border/40 shrink-0">
          <SheetTitle className="text-base font-bold text-foreground truncate">
            {editingDepartment ? "Edit Department" : "Add New Department"}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5">
            Name, roles &amp; team members
          </SheetDescription>
        </SheetHeader>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-5 py-3.5 space-y-4">
            {error && (
              <div className="p-2.5 rounded-sm bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </div>
            )}

            <FloatingField
              id="deptName"
              label="Department Name *"
              placeholder="e.g. Engineering, Sales, Marketing"
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              className="pt-1"
              autoFocus
            />

            {!editingDepartment && (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-primary" /> Quick Suggestions
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DEPARTMENT_SUGGESTIONS.slice(0, 4).map((sugg) => (
                    <button
                      key={sugg.name}
                      type="button"
                      onClick={() => handleSelectSuggestion(sugg)}
                      className="text-[11px] px-2.5 py-1 rounded-sm bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/60 transition-colors cursor-pointer font-medium"
                    >
                      + {sugg.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-foreground">
                  Designations / Roles
                </Label>
                <span className="text-[11px] text-muted-foreground">Optional</span>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  placeholder="Type role and click Add"
                  value={currentDesignationInput}
                  onChange={(e) => setCurrentDesignationInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="h-10 text-xs rounded-sm flex-1"
                />
                <Button
                  type="button"
                  onClick={() => handleAddTag()}
                  variant="outline"
                  className="h-10 px-3.5 text-xs font-semibold shrink-0 cursor-pointer rounded-sm gap-1"
                >
                  <Plus className="size-3.5" />
                  <span>Add</span>
                </Button>
              </div>

              {designations.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {designations.map((desig) => (
                    <span
                      key={desig}
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-sm bg-primary/10 text-primary border border-primary/20"
                    >
                      <span>{desig}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(desig)}
                        className="hover:text-rose-600 transition-colors p-0.5 rounded-sm cursor-pointer"
                        title="Remove"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground bg-muted/30 border border-dashed border-border/60 rounded-sm px-3 py-2.5">
                  No roles added yet. Add job titles like Manager, Associate, or Lead.
                </p>
              )}
            </div>

            {/* Assign People Section */}
            <div className="space-y-2.5 pt-1 border-t border-border/40">
              <div className="flex items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Users className="size-3.5 text-primary shrink-0" />
                  <Label className="text-xs font-bold text-foreground truncate">
                    Assign People ({effectiveSelectedIds.length})
                  </Label>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer transition-colors"
                  >
                    Select All
                  </button>
                  {effectiveSelectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearMembers}
                      className="px-2 py-0.5 rounded-sm text-[11px] font-semibold bg-muted text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Search employees to assign..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="pl-8.5 pr-8 h-9 text-xs rounded-sm bg-muted/30 border-border/60"
                />
                {memberSearch && (
                  <button
                    type="button"
                    onClick={() => setMemberSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="rounded-sm border border-border/60 divide-y divide-border/40 bg-background overflow-hidden">
                {isLoadingEmployees ? (
                  <div className="p-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-4 animate-spin text-primary" />
                    <span>Loading employees...</span>
                  </div>
                ) : filteredEmployees.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    No employees found.
                  </div>
                ) : (
                  filteredEmployees.map((emp) => {
                    const empName =
                      emp.name ||
                      `${emp.firstName || ""} ${emp.lastName || ""}`.trim() ||
                      "Employee";
                    const isChecked = selectedSet.has(String(emp._id));

                    return (
                      <button
                        key={emp._id}
                        type="button"
                        onClick={() => toggleMember(emp._id)}
                        className={cn(
                          "w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors cursor-pointer",
                          isChecked ? "bg-primary/5" : "hover:bg-muted/40"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <Asset
                            src={emp.avatar}
                            name={empName}
                            className="size-7.5 rounded-sm shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {empName}
                            </p>
                            <p className="text-[10.5px] text-muted-foreground truncate">
                              {emp.employeeId || "—"}
                              {emp.department ? ` · ${emp.department}` : ""}
                            </p>
                          </div>
                        </div>

                        <div
                          className={cn(
                            "size-4.5 rounded-sm border flex items-center justify-center shrink-0 transition-colors",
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
          </div>

          {/* Sticky Bottom Actions */}
          <div className="px-3.5 py-2.5 sm:px-5 sm:py-3 border-t border-border/40 bg-muted/20 grid grid-cols-2 gap-2.5 shrink-0 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] sm:pb-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-sm text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-sm text-xs sm:text-sm font-semibold cursor-pointer gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>{editingDepartment ? "Save Changes" : "Create"}</span>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export default function DepartmentModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  editingDepartment = null,
}) {
  if (!isOpen) return null;

  return (
    <DepartmentModalInner
      key={editingDepartment?._id || "new-dept"}
      onClose={onClose}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
      editingDepartment={editingDepartment}
    />
  );
}
