"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus, Users } from "lucide-react";

export default function DepartmentsHeader({
  onOpenCreateModal,
}) {
  return (
    <div className="flex items-center justify-end gap-2 w-full pb-3 border-b border-border/40">
      <Link href="/admin/employees" className="flex-1 sm:flex-initial">
        <Button
          variant="outline"
          size="sm"
          className="w-full sm:w-auto h-9 px-3 rounded-md text-xs font-semibold cursor-pointer border-border hover:bg-accent shadow-2xs"
        >
          <Users className="size-3.5 mr-1.5 text-muted-foreground" /> View Employees
        </Button>
      </Link>

      <Button
        onClick={onOpenCreateModal}
        size="sm"
        className="flex-1 sm:flex-initial h-9 px-3.5 rounded-md text-xs font-semibold cursor-pointer shadow-xs bg-primary hover:bg-primary/90 text-white"
      >
        <Plus className="size-4 mr-1.5" /> Add Department
      </Button>
    </div>
  );
}
