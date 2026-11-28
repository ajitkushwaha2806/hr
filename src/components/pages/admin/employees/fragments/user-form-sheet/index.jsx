"use client";
import { useState, useEffect } from "react";
import axios from "axios";
import { User, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Spinner } from "@/components/global/loader";
import { DatePicker } from "@/components/ui/date-picker";
import useNotification from "@/store/hooks/useNotification";
import { useDepartments } from "@/store/hooks/useDepartments";
import { NOTIFICATION_MESSAGES } from "@/constants/notification";
import { DEPARTMENTS, EMPLOYMENT_TYPES } from "../../helpers/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

function getEmployeeFormData(employee) {
  if (!employee) {
    return {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      employeeId: "",
      department: "Engineering",
      designation: "",
      employmentType: "Full-Time",
      status: "Active",
      joiningDate: new Date().toISOString().split("T")[0],
      salary: "",
      isTeamLead: false,
      teamLeads: [],
      city: "",
      bankName: "",
      accountHolderName: "",
      accountNumber: "",
      ifscCode: "",
      branchName: "",
      upiId: "",
    };
  }

  // Extract initial teamLeads array
  const initialTeamLeads = [];
  if (Array.isArray(employee.teamLeads) && employee.teamLeads.length > 0) {
    employee.teamLeads.forEach((tl) => {
      const id = (tl?._id || tl)?.toString();
      if (id && !initialTeamLeads.includes(id)) initialTeamLeads.push(id);
    });
  } else if (employee.teamLead) {
    const id = (employee.teamLead?._id || employee.teamLead)?.toString();
    if (id && !initialTeamLeads.includes(id)) initialTeamLeads.push(id);
  }

  return {
    firstName: employee.firstName || "",
    lastName: employee.lastName || "",
    email: employee.email || "",
    phone: employee.phone || "",
    employeeId: employee.employeeId || "",
    department: employee.department || "Engineering",
    designation: employee.designation || "",
    employmentType: employee.employmentType || "Full-Time",
    status: employee.status || "Active",
    joiningDate: employee.joiningDate
      ? new Date(employee.joiningDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    salary: employee.salary != null ? String(employee.salary) : "",
    isTeamLead: Boolean(employee.isTeamLead || employee.role === "TEAM_LEAD"),
    teamLeads: initialTeamLeads,
    city: employee.address?.city || "",
    bankName: employee.bankDetails?.bankName || "",
    accountHolderName: employee.bankDetails?.accountHolderName || "",
    accountNumber: employee.bankDetails?.accountNumber || "",
    ifscCode: employee.bankDetails?.ifscCode || "",
    branchName: employee.bankDetails?.branchName || "",
    upiId: employee.bankDetails?.upiId || "",
  };
}

export default function EmployeeFormSheet({ isOpen, onClose, employee, onSave, isLoading }) {
  const isEditMode = Boolean(employee);
  const notify = useNotification();
  const { departments: dbDepartments = [] } = useDepartments();

  const [formData, setFormData] = useState(() => getEmployeeFormData(employee));
  const [prevKey, setPrevKey] = useState("");
  const [errors, setErrors] = useState({});
  const [teamLeads, setTeamLeads] = useState([]);
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (isOpen) {
      fetch("/api/employees?teamLeads=true")
        .then((res) => res.json())
        .then((data) => {
          if (isMounted && data?.success && Array.isArray(data.data)) {
            setTeamLeads(data.data);
          }
        })
        .catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const availableDepts = dbDepartments.length > 0 ? dbDepartments.map((d) => d.name) : DEPARTMENTS;
  const currentDeptObj = dbDepartments.find(
    (d) => d.name?.toLowerCase().trim() === (formData.department || "").toLowerCase().trim()
  );
  const availableDesignations = currentDeptObj?.designations || [];


  const currentKey = `${employee?._id || "new"}_${isOpen ? "open" : "closed"}`;
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    setFormData(getEmployeeFormData(employee));
    setErrors({});
  }

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleAddTeamLead = (leadId) => {
    if (!leadId || leadId === "placeholder") return;
    setFormData((prev) => {
      const current = Array.isArray(prev.teamLeads) ? prev.teamLeads : [];
      if (current.includes(leadId)) return prev;
      return {
        ...prev,
        teamLeads: [...current, leadId],
      };
    });
  };

  const handleRemoveTeamLead = (leadId) => {
    setFormData((prev) => ({
      ...prev,
      teamLeads: (Array.isArray(prev.teamLeads) ? prev.teamLeads : []).filter((id) => id !== leadId),
    }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.firstName.trim()) errs.firstName = "First name is required";
    if (!formData.lastName.trim()) errs.lastName = "Last name is required";
    if (!formData.email.trim()) {
      errs.email = "Email is required";
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      errs.email = "Please enter a valid email address";
    }
    if (!formData.phone.trim()) errs.phone = "Phone number is required";
    if (isEditMode) {
      if (!formData.designation.trim()) errs.designation = "Job title/designation is required";
      if (!formData.department) errs.department = "Department is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      notify.warning(NOTIFICATION_MESSAGES.EMPLOYEE.VALIDATION_ERROR);
      return;
    }

    if (!isEditMode) {
      try {
        setIsSendingInvite(true);
        const res = await axios.post("/api/organization/invite", {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          role: "org:member",
        });
        notify.success(res.data?.message || `Invite sent to ${formData.email.trim().toLowerCase()}`);
        onClose();
      } catch (err) {
        notify.error(err?.response?.data?.message || "Failed to send invitation");
      } finally {
        setIsSendingInvite(false);
      }
      return;
    }

    const payload = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      employeeId: formData.employeeId.trim() || undefined,
      department: formData.department,
      designation: formData.designation.trim(),
      employmentType: formData.employmentType,
      status: formData.status,
      joiningDate: formData.joiningDate ? new Date(formData.joiningDate) : new Date(),
      salary: formData.salary ? Number(formData.salary) : 0,
      isTeamLead: Boolean(formData.isTeamLead),
      teamLeads: formData.teamLeads || [],
      teamLead: (formData.teamLeads && formData.teamLeads[0]) || null,
      address: {
        city: formData.city.trim(),
      },
      bankDetails: {
        bankName: formData.bankName.trim(),
        accountHolderName: formData.accountHolderName.trim() || `${formData.firstName} ${formData.lastName}`.trim(),
        accountNumber: formData.accountNumber.trim(),
        ifscCode: formData.ifscCode.trim().toUpperCase(),
        branchName: formData.branchName.trim(),
        upiId: formData.upiId.trim(),
      },
    };

    await onSave(payload);
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        <SheetHeader className="px-4 sm:px-6 py-3.5 sm:py-4 pr-12 border-b border-border/40 shrink-0">
          <SheetTitle className="text-base sm:text-lg font-bold text-foreground">
            {isEditMode ? "Edit Employee Profile" : "Onboard New Employee"}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5">
            {isEditMode
              ? "Update job details, contact info, and permissions"
              : "Add a new team member to your organization"}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-5">
            {/* Basic Info */}
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <FloatingField
                  label="First Name *"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={(e) => handleChange("firstName", e.target.value)}
                  error={errors.firstName}
                />
                <FloatingField
                  label="Last Name *"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={(e) => handleChange("lastName", e.target.value)}
                  error={errors.lastName}
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                <FloatingField
                  label="Work Email *"
                  type="email"
                  placeholder="john.doe@company.com"
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  error={errors.email}
                />
                <FloatingField
                  label="Phone Number *"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  error={errors.phone}
                />
              </div>
            </div>

            {!isEditMode && (
              <p className="text-[11px] text-muted-foreground bg-muted/40 border border-border/50 rounded-md px-3 py-2 leading-relaxed">
                An onboarding invite email will be sent so they can register and join your organization.
              </p>
            )}

            {isEditMode && (
              <>
            <div className="space-y-3 pt-3.5 border-t border-border/40">
              <div className="grid grid-cols-2 gap-3 items-start">
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Employee ID</Label>
                  <Input
                    placeholder="Auto if empty"
                    value={formData.employeeId}
                    onChange={(e) => handleChange("employeeId", e.target.value)}
                    className="w-full h-9 text-xs uppercase rounded-md"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Department *</Label>
                  <Select
                    value={formData.department}
                    onValueChange={(val) => handleChange("department", val)}
                  >
                    <SelectTrigger className="w-full h-9 text-xs rounded-md min-w-0">
                      <SelectValue placeholder="Select Department" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableDepts.map((dept) => (
                        <SelectItem key={dept} value={dept} className="text-xs">
                          {dept}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3 items-start">
                  <div className="space-y-1.5 min-w-0">
                    <Label className="text-xs font-semibold">Job Designation *</Label>
                    <Input
                      placeholder="e.g. Sales Executive"
                      value={formData.designation}
                      onChange={(e) => handleChange("designation", e.target.value)}
                      className="w-full h-9 text-xs rounded-md"
                    />
                    {errors.designation && (
                      <span className="text-[11px] text-destructive">{errors.designation}</span>
                    )}
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <Label className="text-xs font-semibold">Employment Type</Label>
                    <Select
                      value={formData.employmentType}
                      onValueChange={(val) => handleChange("employmentType", val)}
                    >
                      <SelectTrigger className="w-full h-9 text-xs rounded-md min-w-0">
                        <SelectValue placeholder="Select Type" />
                      </SelectTrigger>
                      <SelectContent>
                        {EMPLOYMENT_TYPES.map((type) => (
                          <SelectItem key={type} value={type} className="text-xs">
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {availableDesignations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {availableDesignations.map((desig) => (
                      <button
                        key={desig}
                        type="button"
                        onClick={() => handleChange("designation", desig)}
                        className={`text-[10.5px] px-2.5 py-0.5 rounded-md border transition-colors cursor-pointer ${
                          formData.designation === desig
                            ? "bg-primary text-primary-foreground border-primary font-semibold"
                            : "bg-muted/50 text-muted-foreground border-border/60 hover:bg-muted"
                        }`}
                      >
                        {desig}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 items-start">
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(val) => handleChange("status", val)}
                  >
                    <SelectTrigger className="w-full h-9 text-xs rounded-md min-w-0">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active" className="text-xs">Active</SelectItem>
                      <SelectItem value="Probation" className="text-xs">Probation</SelectItem>
                      <SelectItem value="On Leave" className="text-xs">On Leave</SelectItem>
                      <SelectItem value="Inactive" className="text-xs">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Date of Joining</Label>
                  <DatePicker
                    value={formData.joiningDate}
                    onChange={(val) => handleChange("joiningDate", val)}
                    placeholder="Select date"
                    className="w-full h-9 rounded-md"
                  />
                </div>
              </div>
            </div>

            {/* Team Hierarchy & Leadership */}
            <div className="space-y-3 pt-3.5 border-t border-border/40">
              <div className="p-3 rounded-md border border-border/60 bg-muted/20 space-y-3">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isTeamLead)}
                    onChange={(e) => handleChange("isTeamLead", e.target.checked)}
                    className="mt-0.5 size-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-foreground">
                      Designate as Team Lead (TL)
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Can monitor team attendance and review leave requests.
                    </span>
                  </div>
                </label>

                {/* Reports To (Team Leads) with Multiple TL Support */}
                <div className="space-y-2 pt-2.5 border-t border-border/40">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Reports To (Team Leads)</Label>
                    <span className="text-[10px] text-muted-foreground">
                      {formData.teamLeads?.length || 0} assigned
                    </span>
                  </div>

                  {/* Selected Team Leads Badges */}
                  {formData.teamLeads?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 p-2 rounded-md bg-background border border-border/60">
                      {formData.teamLeads.map((tlId) => {
                        const found = teamLeads.find((t) => (t._id || t.id) === tlId);
                        const getTLName = (item) => {
                          if (!item) return null;
                          if (item.name) return item.name;
                          const fn = `${item.firstName || ""} ${item.lastName || ""}`.trim();
                          if (fn) return fn;
                          return item.email || null;
                        };

                        const name =
                          getTLName(found) ||
                          (employee?.teamLead?._id === tlId ? getTLName(employee.teamLead) : null) ||
                          (Array.isArray(employee?.teamLeads) &&
                            getTLName(employee.teamLeads.find((t) => (t._id || t) === tlId))) ||
                          "Team Lead";

                        const designation = found?.designation || "";

                        return (
                          <span
                            key={tlId}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-primary/10 text-primary border border-primary/20 shadow-2xs"
                          >
                            <User className="size-3 shrink-0" />
                            <span className="font-semibold">{name}</span>
                            {designation && (
                              <span className="text-[10px] opacity-75 hidden sm:inline">
                                ({designation})
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveTeamLead(tlId)}
                              className="size-3.5 rounded-full hover:bg-primary/20 flex items-center justify-center cursor-pointer ml-0.5"
                              title={`Remove ${name}`}
                            >
                              <X className="size-2.5" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-3 py-2 rounded-md bg-muted/30 border border-dashed border-border/60 text-xs text-muted-foreground italic">
                      None (Reports directly to Admin / Management)
                    </div>
                  )}

                  {/* Dropdown to add another Team Lead */}
                  <Select
                    value="placeholder"
                    onValueChange={(val) => {
                      if (val && val !== "placeholder") {
                        handleAddTeamLead(val);
                      }
                    }}
                  >
                    <SelectTrigger className="w-full h-9 text-xs bg-background rounded-md min-w-0">
                      <SelectValue placeholder="+ Assign a Team Lead..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 z-[100] w-(--anchor-width) min-w-[280px]">
                      <SelectItem value="placeholder" disabled className="text-xs text-muted-foreground">
                        Select a Team Lead to add...
                      </SelectItem>
                      {teamLeads
                        .filter((tl) => !employee?._id || tl._id !== employee._id)
                        .map((tl) => {
                          const isAssigned = formData.teamLeads?.includes(tl._id);
                          return (
                            <SelectItem
                              key={tl._id}
                              value={tl._id}
                              disabled={isAssigned}
                              className="text-xs cursor-pointer"
                            >
                              <div className="flex items-center justify-between w-full gap-3 py-0.5">
                                <div className="flex flex-col text-left">
                                  <span className="font-semibold text-foreground flex items-center gap-1">
                                    {tl.name || `${tl.firstName || ""} ${tl.lastName || ""}`.trim() || tl.email || "Team Lead"}
                                    {tl.isTeamLead && (
                                      <span className="ml-1 text-[9px] font-bold px-1.5 py-0.2 rounded bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                                        TL
                                      </span>
                                    )}
                                  </span>
                                  <span className="text-[10.5px] text-muted-foreground">
                                    {tl.department || "General"} · {tl.designation || "Lead"} · {tl.employeeId || ""}
                                  </span>
                                </div>
                                {isAssigned && (
                                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                    Assigned
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          );
                        })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Compensation & Location */}
            <div className="space-y-3.5 pt-3 border-t border-border/40">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Monthly Salary (₹/month)</Label>
                  <Input
                    type="number"
                    placeholder="e.g. 65000"
                    value={formData.salary}
                    onChange={(e) => handleChange("salary", e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Work Location / City</Label>
                  <Input
                    placeholder="e.g. Bengaluru, Remote"
                    value={formData.city}
                    onChange={(e) => handleChange("city", e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Bank Details */}
            <div className="space-y-3.5 pt-3 border-t border-border/40">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Bank Name</Label>
                  <Input
                    placeholder="e.g. HDFC Bank, SBI"
                    value={formData.bankName}
                    onChange={(e) => handleChange("bankName", e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Account Holder Name</Label>
                  <Input
                    placeholder="e.g. John Doe"
                    value={formData.accountHolderName}
                    onChange={(e) => handleChange("accountHolderName", e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Account Number</Label>
                  <Input
                    placeholder="e.g. 123456789012"
                    value={formData.accountNumber}
                    onChange={(e) => handleChange("accountNumber", e.target.value.replace(/\D/g, ""))}
                    className="h-9 text-xs font-mono"
                    maxLength={18}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">IFSC Code</Label>
                  <Input
                    placeholder="e.g. HDFC0001234"
                    value={formData.ifscCode}
                    onChange={(e) => handleChange("ifscCode", e.target.value.toUpperCase().trim())}
                    className="h-9 text-xs uppercase font-mono"
                    maxLength={11}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">Branch Name</Label>
                  <Input
                    placeholder="e.g. Koramangala"
                    value={formData.branchName}
                    onChange={(e) => handleChange("branchName", e.target.value)}
                    className="w-full h-9 text-xs rounded-md"
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <Label className="text-xs font-semibold">UPI ID</Label>
                  <Input
                    placeholder="e.g. user@okhdfcbank"
                    value={formData.upiId}
                    onChange={(e) => handleChange("upiId", e.target.value.trim().toLowerCase())}
                    className="w-full h-9 text-xs rounded-md"
                  />
                </div>
              </div>
            </div>
              </>
            )}
          </div>

          <div className="px-4 py-2.5 sm:px-6 sm:py-3 border-t border-border/40 bg-muted/20 grid grid-cols-2 gap-2.5 shrink-0 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] sm:pb-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading || isSendingInvite}
              className="w-full h-10.5 text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading || isSendingInvite}
              className="w-full h-10.5 text-xs sm:text-sm rounded-md font-semibold px-4 gap-1.5 cursor-pointer"
            >
              {(isLoading || isSendingInvite) && <Spinner size="xs" className="mr-1" />}
              <span>{isEditMode ? "Save Changes" : "Send Invite"}</span>
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
