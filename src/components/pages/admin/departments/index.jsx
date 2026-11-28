"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useDepartments } from "@/store/hooks/useDepartments";
import { ConfirmDeleteAlert } from "@/components/ui/confirm-delete-alert";
import {
  DepartmentsHeader,
  DepartmentCard,
  DepartmentModal,
  DepartmentsSkeleton,
  DepartmentsEmptyState,
} from "./fragments";

export default function DepartmentsManagement() {
  const {
    departments,
    isLoading,
    addDepartment,
    isAdding,
    updateDepartment,
    isUpdating,
    deleteDepartment,
    isDeleting,
  } = useDepartments();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [departmentToDelete, setDepartmentToDelete] = useState(null);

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

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-3 sm:pb-6">
      <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs min-w-0 space-y-4">
      <DepartmentsHeader
        totalCount={departments.length}
        onOpenCreateModal={handleOpenCreateModal}
      />

      {isLoading ? (
        <DepartmentsSkeleton />
      ) : (
        <div className="space-y-4">
          {/* Empty State when no departments exist at all */}
          {departments.length === 0 && (
            <DepartmentsEmptyState onOpenCreateModal={handleOpenCreateModal} />
          )}

          {/* Department Cards Grid */}
          {departments.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {departments.map((dept) => (
                <DepartmentCard
                  key={dept._id}
                  department={dept}
                  onEdit={handleOpenEditModal}
                  onDelete={(d) => setDepartmentToDelete(d)}
                  isDeleting={departmentToDelete?._id === dept._id && isDeleting}
                />
              ))}

              {/* In-grid Add Department action card */}
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="min-h-[120px] sm:min-h-[180px] rounded-md border-2 border-dashed border-border/80 hover:border-primary/50 bg-muted/20 hover:bg-primary/5 p-4 flex flex-col items-center justify-center text-center gap-2 transition-all duration-200 cursor-pointer group"
              >
                <div className="size-9 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Plus className="size-4.5" />
                </div>
                <div>
                  <span className="font-semibold text-xs sm:text-sm text-foreground block">
                    Add New Department
                  </span>
                </div>
              </button>
            </div>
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

      {/* Modern Confirmation Alert for Deletion */}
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
