"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { DEPARTMENT_SUGGESTIONS } from "../constants";
import { X, Plus, Sparkles, Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

function DepartmentModalInner({
  onClose,
  onSubmit,
  isSubmitting = false,
  editingDepartment = null,
}) {
  const [departmentName, setDepartmentName] = useState(() => editingDepartment?.name || "");
  const [designations, setDesignations] = useState(() => editingDepartment?.designations || []);
  const [currentDesignationInput, setCurrentDesignationInput] = useState("");
  const [error, setError] = useState("");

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
    });
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        <SheetHeader className="px-4 sm:px-6 py-3.5 sm:py-4 pr-12 border-b border-border/40 shrink-0">
          <SheetTitle className="text-base sm:text-lg font-bold text-foreground truncate">
            {editingDepartment ? "Edit Department" : "Add New Department"}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5 truncate">
            Configure department name &amp; roles
          </SheetDescription>
        </SheetHeader>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-5">
            {error && (
              <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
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
                      className="text-[11px] px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/60 transition-colors cursor-pointer font-medium"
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
                  className="h-10 text-xs rounded-md flex-1"
                />
                <Button
                  type="button"
                  onClick={() => handleAddTag()}
                  variant="outline"
                  className="h-10 px-3.5 text-xs font-semibold shrink-0 cursor-pointer rounded-md gap-1"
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
                      className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20"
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
                <p className="text-[11px] text-muted-foreground bg-muted/30 border border-dashed border-border/60 rounded-md px-3 py-2.5">
                  No roles added yet. Add job titles like Manager, Associate, or Lead.
                </p>
              )}
            </div>
          </div>

          {/* Sticky Bottom Actions */}
          <div className="px-4 py-2.5 sm:px-6 sm:py-3 border-t border-border/40 bg-muted/20 grid grid-cols-2 gap-2.5 shrink-0 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] sm:pb-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>{editingDepartment ? "Update Department" : "Save Department"}</span>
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
