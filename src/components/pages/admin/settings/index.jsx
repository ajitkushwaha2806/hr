"use client";

import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AttendanceService } from "@/services/frontend/attendance";
import GeofenceMapPicker from "@/components/pages/admin/modals/fragments/geofence-map-picker";
import {
  Building2,
  MapPin,
  Clock,
  ShieldCheck,
  FileSignature,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Upload,
  Globe,
  Mail,
  Phone,
  Compass,
  Trash2,
  Info,
  CreditCard,
  Landmark,
  FileText,
  Scale,
  Stamp,
  Plus,
} from "lucide-react";
import Image from "next/image";
import { TimePicker } from "@/components/ui/time-picker";
import { FloatingField } from "@/components/ui/floating-field";
import { DEFAULT_SALARY_STRUCTURE, normalizeSalaryStructure } from "@/lib/payroll/salary-structure";

const TABS = [
  { id: "profile", label: "Profile", icon: Building2, tag: "Branding" },
  { id: "statutory", label: "Statutory IDs", icon: Scale, tag: "Payslips" },
  { id: "signatory", label: "Signatory", icon: FileSignature, tag: "Letters & NDAs" },
  { id: "payroll", label: "Payroll & Bank", icon: Landmark, tag: "Salaries" },
  { id: "documents", label: "Documents", icon: FileText, tag: "Offers" },
  { id: "geofence", label: "Geofence", icon: MapPin, tag: "Location" },
  { id: "shifts", label: "Shifts & Hours", icon: Clock, tag: "Time & Face" },
];

const PRESET_RADII = [50, 100, 200];

export default function CompanySettingsView() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("profile");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [isDetectingGps, setIsDetectingGps] = useState(false);

  // Upload states
  const [uploadingTarget, setUploadingTarget] = useState(null); // 'logo' | 'stamp' | 'signature'
  const logoInputRef = useRef(null);
  const stampInputRef = useRef(null);
  const signatureInputRef = useRef(null);

  // Form State
  const [formData, setFormData] = useState({
    // Profile & Contact
    companyName: "",
    companyEmail: "",
    companyPhone: "",
    companyWebsite: "",
    companyTagline: "",
    companyAddress: "",
    companyLogo: "",
    companyStamp: "",

    // Statutory & Tax Compliance IDs (For Payslips & Agreements)
    taxId: "", // GSTIN
    cin: "",
    companyPan: "",
    companyTan: "",
    pfCode: "",
    esicCode: "",
    ptRegNumber: "",
    msmeUdyam: "",

    // Authorized Signatory
    companyRepresentative: "",
    companyDesignation: "Authorized Signatory",
    signatoryEmail: "",
    signatoryPhone: "",
    signatoryCity: "",
    signatureImage: "",

    // Corporate Disbursing Bank (For Payslip settlement advice)
    disbursingBankName: "",
    disbursingAccountNumber: "",
    disbursingIfsc: "",
    disbursingBranch: "",

    // Document Defaults (Offer Letters, Appraisal Letters, Contracts)
    standardProbationMonths: 3,
    standardNoticePeriodDays: 30,
    standardWeeklyWorkingHours: 45,
    standardPayCycle: "Monthly (1st to 30th/31st)",
    governingLawCity: "",
    appraisalFrequency: "Annual",

    // Geofence & Office
    officeName: "Headquarters",
    latitude: "28.5355",
    longitude: "77.3910",
    radiusMeters: 50,
    address: "",

    // Shifts & Hours
    shiftStart: "10:00",
    shiftEnd: "19:00",
    gracePeriod: 15,
    halfDayHours: 4.5,
    fullDayHours: 8.0,
    weeklyOffDays: ["Saturday", "Sunday"],
    monthlyAllowedLeaves: 4,
    payForUnusedLeaves: false,

    // Security & Biometric
    matchThreshold: 75,
    requireLiveness: true,
    strictGeofence: true,
    salaryStructure: DEFAULT_SALARY_STRUCTURE,
  });

  const [initialData, setInitialData] = useState(null);

  const fetchSettings = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await AttendanceService.getOfficeLocation();
      const data = res?.data || res || {};

      const loaded = {
        companyName: data.companyName || "",
        companyEmail: data.companyEmail || "",
        companyPhone: data.companyPhone || "",
        companyWebsite: data.companyWebsite || "",
        companyTagline: data.companyTagline || "",
        companyAddress: data.companyAddress || data.address || "",
        companyLogo: data.companyLogo || "",
        companyStamp: data.companyStamp || "",

        taxId: data.taxId || "",
        cin: data.cin || "",
        companyPan: data.companyPan || "",
        companyTan: data.companyTan || "",
        pfCode: data.pfCode || "",
        esicCode: data.esicCode || "",
        ptRegNumber: data.ptRegNumber || "",
        msmeUdyam: data.msmeUdyam || "",

        companyRepresentative: data.companyRepresentative || "",
        companyDesignation: data.companyDesignation || "Authorized Signatory",
        signatoryEmail: data.signatoryEmail || "",
        signatoryPhone: data.signatoryPhone || "",
        signatoryCity: data.signatoryCity || "",
        signatureImage: data.signatureImage || "",

        disbursingBankName: data.disbursingBankName || "",
        disbursingAccountNumber: data.disbursingAccountNumber || "",
        disbursingIfsc: data.disbursingIfsc || "",
        disbursingBranch: data.disbursingBranch || "",

        standardProbationMonths: data.standardProbationMonths != null ? Number(data.standardProbationMonths) : 3,
        standardNoticePeriodDays: data.standardNoticePeriodDays != null ? Number(data.standardNoticePeriodDays) : 30,
        standardWeeklyWorkingHours: data.standardWeeklyWorkingHours != null ? Number(data.standardWeeklyWorkingHours) : 45,
        standardPayCycle: data.standardPayCycle || "Monthly (1st to 30th/31st)",
        governingLawCity: data.governingLawCity || "",
        appraisalFrequency: data.appraisalFrequency || "Annual",

        officeName: data.officeName || "Headquarters",
        latitude: data.latitude != null ? String(data.latitude) : "28.5355",
        longitude: data.longitude != null ? String(data.longitude) : "77.3910",
        radiusMeters: Number(data.radiusMeters) || 50,
        address: data.address || "",

        shiftStart: data.shiftStart || "10:00",
        shiftEnd: data.shiftEnd || "19:00",
        gracePeriod: data.gracePeriod != null ? Number(data.gracePeriod) : 15,
        halfDayHours: data.halfDayHours != null ? Number(data.halfDayHours) : 4.5,
        fullDayHours: data.fullDayHours != null ? Number(data.fullDayHours) : 8.0,
        weeklyOffDays: Array.isArray(data.weeklyOffDays)
          ? data.weeklyOffDays
          : ["Saturday", "Sunday"],
        monthlyAllowedLeaves:
          data.monthlyAllowedLeaves != null ? Number(data.monthlyAllowedLeaves) : 4,
        payForUnusedLeaves: Boolean(data.payForUnusedLeaves),

        matchThreshold: data.matchThreshold != null ? Number(data.matchThreshold) : 75,
        requireLiveness: data.requireLiveness !== undefined ? Boolean(data.requireLiveness) : true,
        strictGeofence: data.strictGeofence !== undefined ? Boolean(data.strictGeofence) : true,
        salaryStructure: normalizeSalaryStructure(data.salaryStructure),
      };

      setFormData(loaded);
      setInitialData(loaded);
    } catch (err) {
      console.error("Failed to fetch company settings:", err);
      setErrorMessage("Could not load current company settings. Please refresh.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isCancelled = false;
    async function load() {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const res = await AttendanceService.getOfficeLocation();
        if (isCancelled) return;
        const data = res?.data || res || {};

        const loaded = {
          companyName: data.companyName || "",
          companyEmail: data.companyEmail || "",
          companyPhone: data.companyPhone || "",
          companyWebsite: data.companyWebsite || "",
          companyTagline: data.companyTagline || "",
          companyAddress: data.companyAddress || data.address || "",
          companyLogo: data.companyLogo || "",
          companyStamp: data.companyStamp || "",

          taxId: data.taxId || "",
          cin: data.cin || "",
          companyPan: data.companyPan || "",
          companyTan: data.companyTan || "",
          pfCode: data.pfCode || "",
          esicCode: data.esicCode || "",
          ptRegNumber: data.ptRegNumber || "",
          msmeUdyam: data.msmeUdyam || "",

          companyRepresentative: data.companyRepresentative || "",
          companyDesignation: data.companyDesignation || "Authorized Signatory",
          signatoryEmail: data.signatoryEmail || "",
          signatoryPhone: data.signatoryPhone || "",
          signatoryCity: data.signatoryCity || "",
          signatureImage: data.signatureImage || "",

          disbursingBankName: data.disbursingBankName || "",
          disbursingAccountNumber: data.disbursingAccountNumber || "",
          disbursingIfsc: data.disbursingIfsc || "",
          disbursingBranch: data.disbursingBranch || "",

          standardProbationMonths: data.standardProbationMonths != null ? Number(data.standardProbationMonths) : 3,
          standardNoticePeriodDays: data.standardNoticePeriodDays != null ? Number(data.standardNoticePeriodDays) : 30,
          standardWeeklyWorkingHours: data.standardWeeklyWorkingHours != null ? Number(data.standardWeeklyWorkingHours) : 45,
          standardPayCycle: data.standardPayCycle || "Monthly (1st to 30th/31st)",
          governingLawCity: data.governingLawCity || "",
          appraisalFrequency: data.appraisalFrequency || "Annual",

          officeName: data.officeName || "Headquarters",
          latitude: data.latitude != null ? String(data.latitude) : "28.5355",
          longitude: data.longitude != null ? String(data.longitude) : "77.3910",
          radiusMeters: Number(data.radiusMeters) || 50,
          address: data.address || "",

          shiftStart: data.shiftStart || "10:00",
          shiftEnd: data.shiftEnd || "19:00",
          gracePeriod: data.gracePeriod != null ? Number(data.gracePeriod) : 15,
          halfDayHours: data.halfDayHours != null ? Number(data.halfDayHours) : 4.5,
          fullDayHours: data.fullDayHours != null ? Number(data.fullDayHours) : 8.0,
          weeklyOffDays: Array.isArray(data.weeklyOffDays)
            ? data.weeklyOffDays
            : ["Saturday", "Sunday"],
          monthlyAllowedLeaves:
            data.monthlyAllowedLeaves != null ? Number(data.monthlyAllowedLeaves) : 4,
          payForUnusedLeaves: Boolean(data.payForUnusedLeaves),

          matchThreshold: data.matchThreshold != null ? Number(data.matchThreshold) : 75,
          requireLiveness: data.requireLiveness !== undefined ? Boolean(data.requireLiveness) : true,
          strictGeofence: data.strictGeofence !== undefined ? Boolean(data.strictGeofence) : true,
          salaryStructure: normalizeSalaryStructure(data.salaryStructure),
        };

        setFormData(loaded);
        setInitialData(loaded);
      } catch (err) {
        if (!isCancelled) {
          console.error("Failed to fetch company settings:", err);
          setErrorMessage("Could not load current company settings. Please refresh.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }
    load();
    return () => {
      isCancelled = true;
    };
  }, []);

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    setStatusMessage(null);
  };

  const handleDetectGPS = () => {
    setIsDetectingGps(true);
    setErrorMessage(null);
    if (!navigator.geolocation) {
      setErrorMessage("Geolocation is not supported by your browser.");
      setIsDetectingGps(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setFormData((prev) => ({
          ...prev,
          latitude: latitude.toFixed(7),
          longitude: longitude.toFixed(7),
        }));
        setStatusMessage(`Captured: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        setIsDetectingGps(false);
      },
      (err) => {
        console.warn("GPS capture error:", err);
        setErrorMessage("Failed to acquire device location. Check permissions.");
        setIsDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleFileUpload = async (file, fieldKey, categoryName) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file (PNG, JPG, SVG, or WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Uploaded file must be under 5MB.");
      return;
    }

    try {
      setUploadingTarget(fieldKey);
      setErrorMessage(null);
      const uploadFormData = new FormData();
      uploadFormData.append("file", file);
      uploadFormData.append("category", categoryName);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: uploadFormData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to upload image");
      }

      const uploadedUrl = data.data?.url || data.url;
      if (uploadedUrl) {
        handleChange(fieldKey, uploadedUrl);
        setStatusMessage("File uploaded and linked successfully!");
      }
    } catch (err) {
      console.error(`Upload error for ${fieldKey}:`, err);
      setErrorMessage(err.message || "Could not upload image.");
    } finally {
      setUploadingTarget(null);
      if (logoInputRef.current) logoInputRef.current.value = "";
      if (stampInputRef.current) stampInputRef.current.value = "";
      if (signatureInputRef.current) signatureInputRef.current.value = "";
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    try {
      setIsSaving(true);
      setErrorMessage(null);
      setStatusMessage(null);

      const payload = {
        companyName: formData.companyName.trim(),
        companyEmail: formData.companyEmail.trim(),
        companyPhone: formData.companyPhone.trim(),
        companyWebsite: formData.companyWebsite.trim(),
        companyTagline: formData.companyTagline.trim(),
        companyAddress: formData.companyAddress.trim(),
        companyLogo: formData.companyLogo.trim(),
        companyStamp: formData.companyStamp.trim(),

        taxId: formData.taxId.trim(),
        cin: formData.cin.trim(),
        companyPan: formData.companyPan.trim(),
        companyTan: formData.companyTan.trim(),
        pfCode: formData.pfCode.trim(),
        esicCode: formData.esicCode.trim(),
        ptRegNumber: formData.ptRegNumber.trim(),
        msmeUdyam: formData.msmeUdyam.trim(),

        companyRepresentative: formData.companyRepresentative.trim(),
        companyDesignation: formData.companyDesignation.trim() || "Authorized Signatory",
        signatoryEmail: formData.signatoryEmail.trim(),
        signatoryPhone: formData.signatoryPhone.trim(),
        signatoryCity: formData.signatoryCity.trim(),
        signatureImage: formData.signatureImage.trim(),

        disbursingBankName: formData.disbursingBankName.trim(),
        disbursingAccountNumber: formData.disbursingAccountNumber.trim(),
        disbursingIfsc: formData.disbursingIfsc.trim(),
        disbursingBranch: formData.disbursingBranch.trim(),

        standardProbationMonths: Number(formData.standardProbationMonths) || 3,
        standardNoticePeriodDays: Number(formData.standardNoticePeriodDays) || 30,
        standardWeeklyWorkingHours: Number(formData.standardWeeklyWorkingHours) || 45,
        standardPayCycle: formData.standardPayCycle.trim() || "Monthly (1st to 30th/31st)",
        governingLawCity: formData.governingLawCity.trim(),
        appraisalFrequency: formData.appraisalFrequency.trim() || "Annual",

        officeName: formData.officeName.trim() || "Headquarters",
        latitude: Number(formData.latitude),
        longitude: Number(formData.longitude),
        radiusMeters: Number(formData.radiusMeters) || 50,
        address: formData.address.trim() || formData.companyAddress.trim(),

        shiftStart: formData.shiftStart || "10:00",
        shiftEnd: formData.shiftEnd || "19:00",
        gracePeriod: Number(formData.gracePeriod) || 15,
        halfDayHours: Number(formData.halfDayHours) || 4.5,
        fullDayHours: Number(formData.fullDayHours) || 8.0,
        weeklyOffDays: formData.weeklyOffDays,
        monthlyAllowedLeaves: Math.max(
          0,
          Math.min(31, Number(formData.monthlyAllowedLeaves ?? 4) || 0)
        ),
        payForUnusedLeaves: Boolean(formData.payForUnusedLeaves),

        matchThreshold: Number(formData.matchThreshold) || 75,
        requireLiveness: Boolean(formData.requireLiveness),
        strictGeofence: Boolean(formData.strictGeofence),
        salaryStructure: normalizeSalaryStructure(formData.salaryStructure),
      };

      await Promise.all([
        AttendanceService.setOfficeLocation(payload),
        fetch("/api/organization", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: payload.companyName,
            logo: payload.companyLogo,
            email: payload.companyEmail,
            phone: payload.companyPhone,
            website: payload.companyWebsite,
            address: payload.companyAddress || payload.address,
          }),
        }).catch((e) => console.warn("Organization sync warning:", e)),
      ]);

      setInitialData({ ...formData });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["payroll-monthly"] }),
        queryClient.invalidateQueries({ queryKey: ["office-location"] }),
        queryClient.invalidateQueries({ queryKey: ["payslip-attendance"] }),
        queryClient.invalidateQueries({ queryKey: ["payslip-modal-db"] }),
      ]);
      setStatusMessage("All company and document settings saved successfully!");
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (err) {
      console.error("Error saving settings:", err);
      setErrorMessage(err.response?.data?.message || err.message || "Failed to save settings.");
    } finally {
      setIsSaving(false);
    }
  };

  const isDirty = initialData && JSON.stringify(initialData) !== JSON.stringify(formData);

  if (isLoading) {
    return (
      <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-3 sm:pb-6">
        <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs min-w-0 flex flex-col items-center justify-center min-h-[350px] space-y-3">
          <RefreshCw className="size-7 animate-spin text-primary" />
          <p className="text-xs font-semibold text-muted-foreground">Loading HrBook.in settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-3 sm:pb-6">
      <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs min-w-0 space-y-3 sm:space-y-4">
      {/* Functional Top Bar: Tabs + Icon-Only Reload in one single row */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/60 min-w-0">
        <div className="flex items-center md:flex-wrap gap-1.5 overflow-x-auto md:overflow-visible pb-0.5 md:pb-0 scrollbar-none touch-pan-x snap-x flex-1 min-w-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[34px] sm:min-h-[36px] rounded-md text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap cursor-pointer shrink-0 snap-start ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/60"
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={fetchSettings}
          disabled={isLoading || isSaving}
          className="size-8.5 sm:size-9 rounded-md border border-border bg-background hover:bg-muted text-foreground transition-all flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0"
          title="Reload settings"
          aria-label="Reload settings"
        >
          <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin text-primary" : ""}`} />
        </button>
      </div>

      {/* Notifications */}
      {statusMessage && (
        <div className="flex items-center gap-2.5 p-3 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-medium animate-in fade-in">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="flex-1 min-w-0">{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2.5 p-3 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-800 dark:text-rose-300 text-xs font-medium animate-in fade-in">
          <AlertCircle className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span className="flex-1 min-w-0">{errorMessage}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: Profile & Branding                                     */}
      {/* ============================================================== */}
      {activeTab === "profile" && (
        <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-150">
          {/* Visual Assets (Logo + Company Seal) Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {/* Card: Company Logo */}
            <div className="p-3.5 sm:p-4 bg-card border border-border/60 rounded-md shadow-xs space-y-3">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">Company Logo</h2>

              <div className="flex items-center gap-3.5">
                <div className="relative size-16 sm:size-18 rounded-md border-2 border-dashed border-border bg-muted/30 overflow-hidden shrink-0 flex items-center justify-center shadow-inner">
                  {formData.companyLogo && (formData.companyLogo.startsWith("http") || formData.companyLogo.startsWith("/") || formData.companyLogo.startsWith("data:")) ? (
                    <Image
                      src={formData.companyLogo}
                      alt="Company Logo"
                      fill
                      className="object-contain p-1.5"
                      unoptimized
                    />
                  ) : (
                    <Building2 className="size-7 text-muted-foreground/40" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="file"
                      ref={logoInputRef}
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], "companyLogo", "company-logo")}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={uploadingTarget === "companyLogo"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {uploadingTarget === "companyLogo" ? (
                        <RefreshCw className="size-3 animate-spin" />
                      ) : (
                        <Upload className="size-3" />
                      )}
                      <span>{uploadingTarget === "companyLogo" ? "Uploading..." : "Upload Logo"}</span>
                    </button>

                    {formData.companyLogo && (
                      <button
                        type="button"
                        onClick={() => handleChange("companyLogo", "")}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border text-xs text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-snug">
                    Square PNG, SVG, or WEBP (Transparent recommended)
                  </p>
                </div>
              </div>
            </div>

            {/* Card: Official Seal / Round Stamp */}
            <div className="p-3.5 sm:p-4 bg-card border border-border/60 rounded-md shadow-xs space-y-3">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">Company Stamp / Seal</h2>

              <div className="flex items-center gap-3.5">
                <div className="relative size-16 sm:size-18 rounded-full border-2 border-dashed border-amber-500/40 bg-muted/30 overflow-hidden shrink-0 flex items-center justify-center shadow-inner">
                  {formData.companyStamp ? (
                    <Image
                      src={formData.companyStamp}
                      alt="Company Seal"
                      fill
                      className="object-contain p-1"
                      unoptimized
                    />
                  ) : (
                    <Stamp className="size-7 text-amber-500/50" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="file"
                      ref={stampInputRef}
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], "companyStamp", "company-stamp")}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => stampInputRef.current?.click()}
                      disabled={uploadingTarget === "companyStamp"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {uploadingTarget === "companyStamp" ? (
                        <RefreshCw className="size-3 animate-spin" />
                      ) : (
                        <Upload className="size-3" />
                      )}
                      <span>{uploadingTarget === "companyStamp" ? "Uploading..." : "Upload Seal / Stamp"}</span>
                    </button>

                    {formData.companyStamp && (
                      <button
                        type="button"
                        onClick={() => handleChange("companyStamp", "")}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border text-xs text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-snug">
                    Circular transparent PNG of company stamp (Max 5MB)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Company Details Form */}
          <div className="p-3.5 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-5">
            <h2 className="text-xs sm:text-sm font-bold text-foreground">
              Company Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-1">
              <FloatingField
                label="Registered Legal Entity Name *"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. Kravy Software Development Private Limited"
                value={formData.companyName}
                onChange={(e) => handleChange("companyName", e.target.value)}
                inputClassName="font-medium"
              />

              <FloatingField
                label="Brand / Trade Name or Tagline"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. Next-Gen Enterprise Solutions & Cloud Applications"
                value={formData.companyTagline}
                onChange={(e) => handleChange("companyTagline", e.target.value)}
              />

              <FloatingField
                label="Official Website URL"
                labelBgClassName="bg-card"
                icon={Globe}
                type="url"
                placeholder="https://hrbook.in"
                value={formData.companyWebsite}
                onChange={(e) => handleChange("companyWebsite", e.target.value)}
              />

              <FloatingField
                label="Official HR / Support Email"
                labelBgClassName="bg-card"
                icon={Mail}
                type="email"
                placeholder="hr@hrbook.in"
                value={formData.companyEmail}
                onChange={(e) => handleChange("companyEmail", e.target.value)}
              />

              <FloatingField
                label="Corporate Contact Phone"
                labelBgClassName="bg-card"
                icon={Phone}
                type="tel"
                placeholder="+91 88260 73117"
                value={formData.companyPhone}
                onChange={(e) => handleChange("companyPhone", e.target.value)}
                className="sm:col-span-2"
              />

              <FloatingField
                label="Registered Headquarters Address"
                labelBgClassName="bg-card"
                className="sm:col-span-2"
              >
                <textarea
                  rows={2}
                  placeholder="e.g. 3rd Floor, 599 Rajokari, New Delhi - 110038"
                  value={formData.companyAddress}
                  onChange={(e) => handleChange("companyAddress", e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-3 bg-transparent border-0 focus:outline-none focus:ring-0 resize-none rounded-md"
                />
              </FloatingField>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: Statutory & Tax Compliance IDs (Mandatory on Payslips) */}
      {/* ============================================================== */}
      {activeTab === "statutory" && (
        <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-150">
          <div className="p-3.5 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-1">
              <FloatingField
                label="Company PAN (Permanent Account) *"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. AABCK1234F"
                value={formData.companyPan}
                onChange={(e) => handleChange("companyPan", e.target.value.toUpperCase())}
                inputClassName="uppercase font-mono tracking-wider font-semibold"
              />

              <FloatingField
                label="Company TAN (Tax Deduction)"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. DELA12345B"
                value={formData.companyTan}
                onChange={(e) => handleChange("companyTan", e.target.value.toUpperCase())}
                inputClassName="uppercase font-mono tracking-wider font-semibold"
              />

              <FloatingField
                label="GSTIN / Tax ID Number"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. 07AAAAA0000A1Z5"
                value={formData.taxId}
                onChange={(e) => handleChange("taxId", e.target.value.toUpperCase())}
                inputClassName="uppercase font-mono tracking-wider"
              />

              <FloatingField
                label="CIN (Corporate Identity)"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. U72900DL2024PTC123456"
                value={formData.cin}
                onChange={(e) => handleChange("cin", e.target.value.toUpperCase())}
                inputClassName="uppercase font-mono tracking-wider"
              />

              <FloatingField
                label="PF / EPF Code"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. DL/CPM/0012345/000"
                value={formData.pfCode}
                onChange={(e) => handleChange("pfCode", e.target.value.toUpperCase())}
                inputClassName="uppercase font-mono tracking-wider"
              />

              <FloatingField
                label="ESIC Code (17 digits)"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. 11000123450001001"
                value={formData.esicCode}
                onChange={(e) => handleChange("esicCode", e.target.value)}
                inputClassName="font-mono tracking-wider"
              />

              <FloatingField
                label="Professional Tax (PT) Reg."
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. PT-DL-9876543"
                value={formData.ptRegNumber}
                onChange={(e) => handleChange("ptRegNumber", e.target.value)}
                inputClassName="font-mono uppercase"
              />

              <FloatingField
                label="MSME / Udyam Number"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. UDYAM-DL-01-0012345"
                value={formData.msmeUdyam}
                onChange={(e) => handleChange("msmeUdyam", e.target.value.toUpperCase())}
                inputClassName="uppercase font-mono"
              />
            </div>

            <div className="p-3 rounded-md bg-blue-500/10 border border-blue-500/20 text-xs text-blue-900 dark:text-blue-300 flex items-start gap-2.5">
              <Info className="size-4 shrink-0 text-blue-600 dark:text-blue-400 mt-0.5" />
              <p className="leading-relaxed text-[11px]">
                <strong>Compliance Note:</strong> Having company PAN, PF Establishment Code, and ESIC Code pre-filled is mandatory for issuing legally audit-compliant salary slips under the Code on Wages and Indian PF/ESIC acts.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: Authorized Signatory (Offers, NDAs, Appraisals)         */}
      {/* ============================================================== */}
      {activeTab === "signatory" && (
        <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-150">
          <div className="p-3.5 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-1">
              <FloatingField
                label="Authorized Signatory Full Name *"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. Akash Verma"
                value={formData.companyRepresentative}
                onChange={(e) => handleChange("companyRepresentative", e.target.value)}
                inputClassName="font-medium"
              />

              <FloatingField
                label="Official Designation *"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. Founder & Chief Executive Officer"
                value={formData.companyDesignation}
                onChange={(e) => handleChange("companyDesignation", e.target.value)}
                inputClassName="font-medium"
              />

              <FloatingField
                label="Signatory Direct Email"
                labelBgClassName="bg-card"
                icon={Mail}
                type="email"
                placeholder="e.g. akash@kravy.in"
                value={formData.signatoryEmail}
                onChange={(e) => handleChange("signatoryEmail", e.target.value)}
              />

              <FloatingField
                label="Signing City / Legal Jurisdiction"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. New Delhi, India"
                value={formData.signatoryCity}
                onChange={(e) => handleChange("signatoryCity", e.target.value)}
              />
            </div>

            {/* Digital Signature Upload */}
            <div className="pt-3 border-t border-border/40 space-y-3">
              <h3 className="text-xs font-bold text-foreground">Digital Signature</h3>

              <div className="flex items-center gap-3.5">
                <div className="relative h-14 w-28 rounded-md border-2 border-dashed border-border bg-muted/30 overflow-hidden shrink-0 flex items-center justify-center">
                  {formData.signatureImage ? (
                    <Image
                      src={formData.signatureImage}
                      alt="Signature"
                      fill
                      className="object-contain p-1.5"
                      unoptimized
                    />
                  ) : (
                    <FileSignature className="size-5 text-muted-foreground/40" />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    ref={signatureInputRef}
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e.target.files?.[0], "signatureImage", "company-signature")}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => signatureInputRef.current?.click()}
                    disabled={uploadingTarget === "signatureImage"}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {uploadingTarget === "signatureImage" ? (
                      <RefreshCw className="size-3 animate-spin" />
                    ) : (
                      <Upload className="size-3" />
                    )}
                    <span>{uploadingTarget === "signatureImage" ? "Uploading..." : "Upload Signature"}</span>
                  </button>

                  {formData.signatureImage && (
                    <button
                      type="button"
                      onClick={() => handleChange("signatureImage", "")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border text-xs text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: Corporate Disbursing Bank & Payroll Cycle               */}
      {/* ============================================================== */}
      {activeTab === "payroll" && (
        <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-150">
          <div className="p-3.5 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-1">
              <FloatingField
                label="Corporate Bank Name"
                labelBgClassName="bg-card"
                icon={Landmark}
                type="text"
                placeholder="e.g. HDFC Bank Ltd. / ICICI Bank"
                value={formData.disbursingBankName}
                onChange={(e) => handleChange("disbursingBankName", e.target.value)}
                inputClassName="font-medium"
              />

              <FloatingField
                label="Disbursing Account Number"
                labelBgClassName="bg-card"
                icon={CreditCard}
                type="text"
                placeholder="e.g. 50200012345678"
                value={formData.disbursingAccountNumber}
                onChange={(e) => handleChange("disbursingAccountNumber", e.target.value)}
                inputClassName="font-mono tracking-wider"
              />

              <FloatingField
                label="Bank IFSC Code"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. HDFC0001234"
                value={formData.disbursingIfsc}
                onChange={(e) => handleChange("disbursingIfsc", e.target.value.toUpperCase())}
                inputClassName="uppercase font-mono tracking-wider font-semibold"
              />

              <FloatingField
                label="Branch Location / City"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. Connaught Place, New Delhi"
                value={formData.disbursingBranch}
                onChange={(e) => handleChange("disbursingBranch", e.target.value)}
              />

              <FloatingField
                label="Standard Salary Cycle"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. Monthly (1st to 30th/31st of month)"
                value={formData.standardPayCycle}
                onChange={(e) => handleChange("standardPayCycle", e.target.value)}
                className="sm:col-span-2"
              />
            </div>
          </div>

          {/* Payslip Salary Structure */}
          <div className="p-3.5 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <h3 className="text-xs sm:text-sm font-bold text-foreground">
                Payslip Salary Structure
              </h3>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-muted/60 border border-border/50 sm:w-64">
                <button
                  type="button"
                  onClick={() =>
                    handleChange("salaryStructure", {
                      ...formData.salaryStructure,
                      mode: "simple",
                    })
                  }
                  className={`py-1.5 px-2.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    formData.salaryStructure?.mode === "simple"
                      ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Simple
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleChange("salaryStructure", {
                      ...formData.salaryStructure,
                      mode: "custom",
                    })
                  }
                  className={`py-1.5 px-2.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    formData.salaryStructure?.mode !== "simple"
                      ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Custom Breakup
                </button>
              </div>
            </div>

            {/* Earnings Components (Custom Mode) */}
            {formData.salaryStructure?.mode !== "simple" && (
              <div className="space-y-2 pt-2 border-t border-border/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">Earnings / Allowances</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleChange("salaryStructure", {
                        ...formData.salaryStructure,
                        earnings: [
                          ...(formData.salaryStructure?.earnings || []),
                          { label: "", calcType: "fixed", value: 0, enabled: true },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 hover:bg-primary/15 text-primary text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    <span>Add Allowance</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {(formData.salaryStructure?.earnings || []).map((item, idx) => (
                    <div key={`earn-${idx}`} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="e.g. Travel Allowance"
                        value={item.label}
                        onChange={(e) => {
                          const next = [...(formData.salaryStructure?.earnings || [])];
                          next[idx] = { ...next[idx], label: e.target.value };
                          handleChange("salaryStructure", {
                            ...formData.salaryStructure,
                            earnings: next,
                          });
                        }}
                        className="flex-1 min-w-0 h-9 text-xs px-3 rounded-md border border-border bg-background focus:outline-none focus:border-primary"
                      />

                      <div className="flex items-center rounded-md border border-border bg-muted/40 p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...(formData.salaryStructure?.earnings || [])];
                            next[idx] = { ...next[idx], calcType: "percent" };
                            handleChange("salaryStructure", {
                              ...formData.salaryStructure,
                              earnings: next,
                            });
                          }}
                          className={`px-2 py-1 rounded-sm text-[11px] font-bold cursor-pointer ${
                            item.calcType !== "fixed"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          %
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...(formData.salaryStructure?.earnings || [])];
                            next[idx] = { ...next[idx], calcType: "fixed" };
                            handleChange("salaryStructure", {
                              ...formData.salaryStructure,
                              earnings: next,
                            });
                          }}
                          className={`px-2 py-1 rounded-sm text-[11px] font-bold cursor-pointer ${
                            item.calcType === "fixed"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          ₹
                        </button>
                      </div>

                      <input
                        type="number"
                        min="0"
                        value={item.value}
                        onChange={(e) => {
                          const next = [...(formData.salaryStructure?.earnings || [])];
                          next[idx] = { ...next[idx], value: Math.max(0, Number(e.target.value) || 0) };
                          handleChange("salaryStructure", {
                            ...formData.salaryStructure,
                            earnings: next,
                          });
                        }}
                        className="w-20 h-9 text-xs px-2.5 rounded-md border border-border bg-background font-mono text-right focus:outline-none focus:border-primary shrink-0"
                      />

                      {(formData.salaryStructure?.earnings || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = (formData.salaryStructure?.earnings || []).filter((_, i) => i !== idx);
                            handleChange("salaryStructure", {
                              ...formData.salaryStructure,
                              earnings: next,
                            });
                          }}
                          className="size-9 rounded-md border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex items-center justify-center shrink-0 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Statutory & Custom Deductions */}
            <div className="space-y-2.5 pt-2 border-t border-border/40">
              <span className="text-xs font-semibold text-foreground block">Statutory Deductions</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "enablePf", label: "Provident Fund (PF)" },
                  { key: "enablePt", label: "Professional Tax (PT)" },
                  { key: "enableTds", label: "TDS / Income Tax" },
                ].map((stat) => {
                  const active = Boolean(formData.salaryStructure?.[stat.key]);
                  return (
                    <button
                      key={stat.key}
                      type="button"
                      onClick={() =>
                        handleChange("salaryStructure", {
                          ...formData.salaryStructure,
                          [stat.key]: !active,
                        })
                      }
                      className={`h-8.5 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-muted/30 border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {stat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Custom Deductions</span>
                <button
                  type="button"
                  onClick={() =>
                    handleChange("salaryStructure", {
                      ...formData.salaryStructure,
                      deductions: [
                        ...(formData.salaryStructure?.deductions || []),
                        { label: "", calcType: "fixed", value: 0, enabled: true },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 hover:bg-primary/15 text-primary text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>Add Deduction</span>
                </button>
              </div>

              {(formData.salaryStructure?.deductions || []).length > 0 && (
                <div className="space-y-2">
                  {(formData.salaryStructure?.deductions || []).map((item, idx) => (
                    <div key={`ded-${idx}`} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="e.g. Meal Coupon / ESIC"
                        value={item.label}
                        onChange={(e) => {
                          const next = [...(formData.salaryStructure?.deductions || [])];
                          next[idx] = { ...next[idx], label: e.target.value };
                          handleChange("salaryStructure", {
                            ...formData.salaryStructure,
                            deductions: next,
                          });
                        }}
                        className="flex-1 min-w-0 h-9 text-xs px-3 rounded-md border border-border bg-background focus:outline-none focus:border-primary"
                      />

                      <div className="flex items-center rounded-md border border-border bg-muted/40 p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...(formData.salaryStructure?.deductions || [])];
                            next[idx] = { ...next[idx], calcType: "percent" };
                            handleChange("salaryStructure", {
                              ...formData.salaryStructure,
                              deductions: next,
                            });
                          }}
                          className={`px-2 py-1 rounded-sm text-[11px] font-bold cursor-pointer ${
                            item.calcType !== "fixed"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          %
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...(formData.salaryStructure?.deductions || [])];
                            next[idx] = { ...next[idx], calcType: "fixed" };
                            handleChange("salaryStructure", {
                              ...formData.salaryStructure,
                              deductions: next,
                            });
                          }}
                          className={`px-2 py-1 rounded-sm text-[11px] font-bold cursor-pointer ${
                            item.calcType === "fixed"
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          ₹
                        </button>
                      </div>

                      <input
                        type="number"
                        min="0"
                        value={item.value}
                        onChange={(e) => {
                          const next = [...(formData.salaryStructure?.deductions || [])];
                          next[idx] = { ...next[idx], value: Math.max(0, Number(e.target.value) || 0) };
                          handleChange("salaryStructure", {
                            ...formData.salaryStructure,
                            deductions: next,
                          });
                        }}
                        className="w-20 h-9 text-xs px-2.5 rounded-md border border-border bg-background font-mono text-right focus:outline-none focus:border-primary shrink-0"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          const next = (formData.salaryStructure?.deductions || []).filter((_, i) => i !== idx);
                          handleChange("salaryStructure", {
                            ...formData.salaryStructure,
                            deductions: next,
                          });
                        }}
                        className="size-9 rounded-md border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex items-center justify-center shrink-0 cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: Document Defaults & Legal Terms                         */}
      {/* ============================================================== */}
      {activeTab === "documents" && (
        <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-150">
          <div className="p-3.5 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:gap-5 pt-1">
              <FloatingField
                label="Probation Period"
                labelBgClassName="bg-card"
              >
                <div className="relative w-full">
                  <input
                    type="number"
                    min="0"
                    max="12"
                    value={formData.standardProbationMonths}
                    onChange={(e) => handleChange("standardProbationMonths", Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-11.5 sm:h-12 text-xs sm:text-sm pl-3 pr-14 bg-transparent border-0 focus:outline-none focus:ring-0 font-mono font-medium rounded-md"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                    months
                  </span>
                </div>
              </FloatingField>

              <FloatingField
                label="Notice Period"
                labelBgClassName="bg-card"
              >
                <div className="relative w-full">
                  <input
                    type="number"
                    min="0"
                    max="180"
                    value={formData.standardNoticePeriodDays}
                    onChange={(e) => handleChange("standardNoticePeriodDays", Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-11.5 sm:h-12 text-xs sm:text-sm pl-3 pr-12 bg-transparent border-0 focus:outline-none focus:ring-0 font-mono font-medium rounded-md"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                    days
                  </span>
                </div>
              </FloatingField>

              <FloatingField
                label="Weekly Working Hours"
                labelBgClassName="bg-card"
              >
                <div className="relative w-full">
                  <input
                    type="number"
                    min="20"
                    max="70"
                    value={formData.standardWeeklyWorkingHours}
                    onChange={(e) => handleChange("standardWeeklyWorkingHours", Math.max(20, Number(e.target.value) || 45))}
                    className="w-full h-11.5 sm:h-12 text-xs sm:text-sm pl-3 pr-14 bg-transparent border-0 focus:outline-none focus:ring-0 font-mono font-medium rounded-md"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                    hrs/wk
                  </span>
                </div>
              </FloatingField>

              <FloatingField
                label="Appraisal Cycle"
                labelBgClassName="bg-card"
                type="text"
                placeholder="e.g. Annual"
                value={formData.appraisalFrequency}
                onChange={(e) => handleChange("appraisalFrequency", e.target.value)}
                inputClassName="font-medium"
              />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: Office & Geofence Boundary                             */}
      {/* ============================================================== */}
      {activeTab === "geofence" && (
        <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-150">
          <div className="p-3.5 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleDetectGPS}
                disabled={isDetectingGps}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md border border-primary/25 bg-primary/10 hover:bg-primary/15 text-xs font-semibold text-primary transition-all cursor-pointer shrink-0 w-full sm:w-auto active:scale-[0.99] disabled:opacity-60"
              >
                <Compass className={`size-4 shrink-0 ${isDetectingGps ? "animate-spin" : ""}`} />
                <span>{isDetectingGps ? "Acquiring Device GPS..." : "Use Current Device Location"}</span>
              </button>
            </div>

            {/* Embedded Map */}
            <div className="space-y-1.5 min-w-0">
              <GeofenceMapPicker
                latitude={formData.latitude}
                longitude={formData.longitude}
                radiusMeters={formData.radiusMeters}
                officeName={formData.officeName || "Office"}
                onChangeLocation={({ latitude: lat, longitude: lng }) => {
                  setFormData((prev) => ({
                    ...prev,
                    latitude: String(lat),
                    longitude: String(lng),
                  }));
                }}
              />
            </div>

            {/* Radius Presets */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-semibold text-foreground block">
                Check-in Radius
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {PRESET_RADII.map((r) => {
                  const isSelected = formData.radiusMeters === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleChange("radiusMeters", r)}
                      className={`h-9 px-3.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                          : "border border-border bg-muted/40 hover:bg-muted text-foreground"
                      }`}
                    >
                      {r}m
                    </button>
                  );
                })}

                <div className="relative ml-auto">
                  <input
                    type="number"
                    min="10"
                    max="5000"
                    placeholder="Custom"
                    value={formData.radiusMeters}
                    onChange={(e) => handleChange("radiusMeters", Math.max(10, Math.min(5000, Number(e.target.value) || 10)))}
                    className="w-24 h-9 text-xs pl-3 pr-6 rounded-md border border-border bg-background focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 font-mono font-semibold"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                    m
                  </span>
                </div>
              </div>
            </div>

            {/* Numerical Coordinates */}
            <div className="grid grid-cols-2 gap-4 pt-3.5 border-t border-border/40">
              <FloatingField
                label="Latitude"
                labelBgClassName="bg-card"
                type="text"
                value={formData.latitude}
                onChange={(e) => handleChange("latitude", e.target.value)}
                inputClassName="font-mono"
              />
              <FloatingField
                label="Longitude"
                labelBgClassName="bg-card"
                type="text"
                value={formData.longitude}
                onChange={(e) => handleChange("longitude", e.target.value)}
                inputClassName="font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 7: Shifts, Working Hours & Biometric Security              */}
      {/* ============================================================== */}
      {activeTab === "shifts" && (
        <div className="animate-in fade-in duration-150">
          <div className="p-4 sm:p-5 bg-card border border-border/60 rounded-md shadow-xs space-y-5">
            {/* Section 1: Daily Shift Timings & Grace Period */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-border/40">
                <div className="size-7 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Clock className="size-3.5" />
                </div>
                <h2 className="text-xs sm:text-sm font-bold text-foreground">
                  Daily Shift Timings &amp; Grace Period
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground block">
                    Shift Start
                  </label>
                  <TimePicker
                    value={formData.shiftStart}
                    onChange={(val) => handleChange("shiftStart", val)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground block">
                    Shift End
                  </label>
                  <TimePicker
                    value={formData.shiftEnd}
                    onChange={(val) => handleChange("shiftEnd", val)}
                  />
                </div>

                <FloatingField
                  label="Grace Period"
                  labelBgClassName="bg-card"
                  className="pt-1"
                >
                  <div className="relative w-full">
                    <input
                      type="number"
                      min="0"
                      max="120"
                      value={formData.gracePeriod}
                      onChange={(e) => handleChange("gracePeriod", Math.max(0, Number(e.target.value) || 0))}
                      className="w-full h-11.5 sm:h-12 text-xs sm:text-sm pl-3 pr-12 bg-transparent border-0 focus:outline-none focus:ring-0 font-mono font-medium rounded-md"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                      min
                    </span>
                  </div>
                </FloatingField>
              </div>
            </div>

            {/* Section 2: Working Hour Thresholds */}
            <div className="pt-4 border-t border-border/40 space-y-4">
              <h3 className="text-xs sm:text-sm font-bold text-foreground">
                Working Hour Thresholds
              </h3>

              <div className="grid grid-cols-2 gap-4 sm:gap-5 pt-1">
                <FloatingField
                  label="Full Day Minimum"
                  labelBgClassName="bg-card"
                >
                  <div className="relative w-full">
                    <input
                      type="number"
                      step="0.5"
                      min="4"
                      max="16"
                      value={formData.fullDayHours}
                      onChange={(e) => handleChange("fullDayHours", Number(e.target.value) || 8.0)}
                      className="w-full h-11.5 sm:h-12 text-xs sm:text-sm pl-3 pr-14 bg-transparent border-0 focus:outline-none focus:ring-0 font-mono font-medium rounded-md"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                      hours
                    </span>
                  </div>
                </FloatingField>

                <FloatingField
                  label="Half Day Minimum"
                  labelBgClassName="bg-card"
                >
                  <div className="relative w-full">
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="8"
                      value={formData.halfDayHours}
                      onChange={(e) => handleChange("halfDayHours", Number(e.target.value) || 4.5)}
                      className="w-full h-11.5 sm:h-12 text-xs sm:text-sm pl-3 pr-14 bg-transparent border-0 focus:outline-none focus:ring-0 font-mono font-medium rounded-md"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                      hours
                    </span>
                  </div>
                </FloatingField>
              </div>

              {/* Monthly Leave Allowance & Unused Leave Encashment Policy */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 items-stretch">
                <FloatingField
                  label="Allowed Leaves / Month"
                  labelBgClassName="bg-card"
                >
                  <div className="relative w-full">
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="31"
                      value={formData.monthlyAllowedLeaves}
                      onChange={(e) => {
                        const raw = e.target.value;
                        handleChange(
                          "monthlyAllowedLeaves",
                          raw === "" ? 0 : Math.max(0, Math.min(31, Number(raw) || 0))
                        );
                      }}
                      className="w-full h-11.5 sm:h-12 text-xs sm:text-sm pl-3 pr-20 bg-transparent border-0 focus:outline-none focus:ring-0 font-mono font-medium rounded-md"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted-foreground">
                      days / mo
                    </span>
                  </div>
                </FloatingField>

                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border border-border/70 bg-muted/20">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground leading-snug">
                      Add Pay if Employee Works on Leave
                    </p>
                    <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                      {formData.payForUnusedLeaves
                        ? "Unused allowed leaves add extra daily pay to expected salary."
                        : "Salary stays capped at base pay even if leaves are unused."}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(formData.payForUnusedLeaves)}
                    onClick={() =>
                      handleChange("payForUnusedLeaves", !formData.payForUnusedLeaves)
                    }
                    className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                      formData.payForUnusedLeaves ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-xs transition-transform ${
                        formData.payForUnusedLeaves ? "translate-x-4.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Section 3: Face Recognition & Anti-Spoofing Controls */}
            <div className="pt-4 border-t border-border/40 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <ShieldCheck className="size-3.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-foreground">
                  Face Recognition &amp; Anti-Spoofing
                </h3>
              </div>

              <div className="p-3.5 rounded-md border border-border/60 bg-muted/20 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-foreground">
                  AI Face Match Confidence
                </label>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-semibold font-mono">
                  {formData.matchThreshold}% ·{" "}
                  {formData.matchThreshold >= 85
                    ? "Strict"
                    : formData.matchThreshold >= 70
                    ? "Standard"
                    : "Permissive"}
                </span>
              </div>

              <input
                type="range"
                min="50"
                max="95"
                step="5"
                value={formData.matchThreshold}
                onChange={(e) => handleChange("matchThreshold", Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-[10.5px] text-muted-foreground font-mono">
                <span>50%</span>
                <span>75% (Recommended)</span>
                <span>95%</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-md border border-border/60 bg-muted/20">
              <p className="text-xs font-semibold text-foreground min-w-0 flex-1">
                Eye Blink Liveness Check
              </p>

              <button
                type="button"
                onClick={() => handleChange("requireLiveness", !formData.requireLiveness)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                  formData.requireLiveness ? "bg-primary" : "bg-muted-foreground/30"
                }`}
                aria-label="Toggle liveness"
              >
                <span
                  className={`inline-block size-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    formData.requireLiveness ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-md border border-border/60 bg-muted/20">
              <p className="text-xs font-semibold text-foreground min-w-0 flex-1">
                Strict Geofence Enforcement
              </p>

              <button
                type="button"
                onClick={() => handleChange("strictGeofence", !formData.strictGeofence)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                  formData.strictGeofence ? "bg-primary" : "bg-muted-foreground/30"
                }`}
                aria-label="Toggle strict geofence"
              >
                <span
                  className={`inline-block size-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    formData.strictGeofence ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Save Bar when dirty (Positioned safely above bottom mobile nav & gesture bar) */}
      {isDirty && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:w-auto z-40 bg-card/95 border border-border/80 shadow-2xl p-2.5 sm:px-4 sm:py-2.5 rounded-md flex items-center justify-between gap-3 backdrop-blur-md animate-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="size-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span className="text-xs font-bold text-foreground truncate">Unsaved Settings</span>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-3.5 py-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-all shadow-md shadow-primary/25 active:scale-95 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shrink-0"
          >
            {isSaving ? <RefreshCw className="size-3 animate-spin" /> : <Save className="size-3" />}
            <span>{isSaving ? "Saving..." : "Save Now"}</span>
          </button>
        </div>
      )}
      </div>
    </div>
  );
}
