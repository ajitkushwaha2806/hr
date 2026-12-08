"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuthUser } from "@/provider/auth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarOff,
  CheckCircle2,
  Clock,
  Crosshair,
  Globe,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Radar,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Spinner } from "@/components/global/loader";
import { cn } from "@/lib/utils";
import useNotification from "@/store/hooks/useNotification";

const WEEK_DAYS = [
  { value: "Monday", short: "Mon" },
  { value: "Tuesday", short: "Tue" },
  { value: "Wednesday", short: "Wed" },
  { value: "Thursday", short: "Thu" },
  { value: "Friday", short: "Fri" },
  { value: "Saturday", short: "Sat" },
  { value: "Sunday", short: "Sun" },
];

export default function BuildOrganizationView() {
  const router = useRouter();
  const { user, signOut } = useAuthUser();
  const notify = useNotification();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(1);

  // Step 1: Company Profile
  const [name, setName] = useState("");
  const [logo, setLogo] = useState("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoInputRef = useRef(null);
  const [email, setEmail] = useState(() => user?.email || "");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");

  // Step 2: Office Location, Shift & Weekly Offs
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radiusMeters, setRadiusMeters] = useState("200");
  const [shiftStart, setShiftStart] = useState("10:00");
  const [shiftEnd, setShiftEnd] = useState("19:00");
  const [gracePeriod, setGracePeriod] = useState("15");
  const [weeklyOffDays, setWeeklyOffDays] = useState(["Saturday", "Sunday"]);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [errors, setErrors] = useState({});

  const clearError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingLogo(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "company-logo");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to upload logo");
      }
      const uploadedUrl = json.data?.url || json.url;
      if (uploadedUrl) {
        setLogo(uploadedUrl);
        notify.success("Company logo uploaded");
      }
    } catch (err) {
      notify.error(err?.message || "Could not upload logo");
    } finally {
      setIsUploadingLogo(false);
      e.target.value = "";
    }
  };

  const handleDetectLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      notify.error("Geolocation is not supported in this browser");
      return;
    }
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setIsDetectingLocation(false);
        notify.success("Current office GPS coordinates captured");
      },
      (err) => {
        setIsDetectingLocation(false);
        notify.error(err?.message || "Could not get current location. Please allow location access.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const toggleWeeklyOffDay = (day) => {
    setWeeklyOffDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await axios.post("/api/organization/create", payload);
      return res.data?.data || res.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["onboarding-status"] }),
        queryClient.invalidateQueries({ queryKey: ["custom-organization"] }),
      ]);
      notify.success("Organization created! Welcome to your Admin Portal.");
      router.replace("/admin/dashboard");
    },
    onError: (err) => {
      notify.error(err?.response?.data?.message || "Failed to create organization");
    },
  });

  const handleNextStep = () => {
    const nextErrors = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Enter at least 2 characters for company name";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid company email (e.g. hr@company.com)";
    }

    const trimmedPhone = phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, "");
    if (
      !trimmedPhone ||
      /[a-zA-Z]/.test(trimmedPhone) ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 15
    ) {
      nextErrors.phone = "Enter a valid 10–15 digit phone number";
    }

    const trimmedWebsite = website.trim();
    if (trimmedWebsite && !/^(https?:\/\/)?[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/.*)?$/.test(trimmedWebsite)) {
      nextErrors.website = "Enter a valid website URL (e.g. https://company.com)";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      notify.warning(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    setStep(2);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (step === 1) {
      handleNextStep();
      return;
    }

    const nextErrors = {};
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (!latitude.trim() || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      nextErrors.latitude = "Enter a valid latitude (-90 to 90)";
    }
    if (!longitude.trim() || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      nextErrors.longitude = "Enter a valid longitude (-180 to 180)";
    }
    if (!shiftStart) {
      nextErrors.shiftStart = "Select shift start time";
    }
    if (!shiftEnd) {
      nextErrors.shiftEnd = "Select shift end time";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      notify.warning(Object.values(nextErrors)[0]);
      return;
    }

    setErrors({});
    createMutation.mutate({
      name: name.trim(),
      logo,
      email: email.trim() || user?.email || "",
      phone: phone.trim(),
      website: website.trim(),
      address: address.trim(),
      latitude: latNum,
      longitude: lngNum,
      radiusMeters: Number(radiusMeters) || 200,
      shiftStart,
      shiftEnd,
      gracePeriod: Number(gracePeriod) || 15,
      weeklyOffDays,
    });
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/sign-in");
  };

  return (
    <div className="min-h-screen w-full bg-slate-50/60 dark:bg-zinc-950 flex flex-col">
      {/* Header matching Employee Onboarding */}
      <header className="sticky top-0 z-30 pt-safe min-h-14 w-full border-b border-border/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 py-2 min-w-0">
          <div className="size-9 rounded-md overflow-hidden border border-border/50 shrink-0 bg-primary">
            <Image
              src={logo || "/assets/icons/hrbook-logo.png?v=2"}
              alt={name || "HrBook.in"}
              width={36}
              height={36}
              className="size-full object-cover"
              priority
              unoptimized
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground tracking-tight truncate">
              {name.trim() || "HrBook.in"}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              Organization Setup &middot; Step 0{step} of 02
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          className="h-8.5 px-2.5 sm:px-3 rounded-md text-xs font-semibold text-muted-foreground hover:text-foreground gap-1.5 shrink-0 cursor-pointer"
        >
          <LogOut className="size-3.5" />
          <span>Sign Out</span>
        </Button>
      </header>

      {/* Main Content Container matching Employee Onboarding */}
      <main className="flex-1 w-full px-0 sm:px-4 lg:px-6 py-0 sm:py-4 flex flex-col">
        <div className="w-full flex-1 sm:flex-initial flex flex-col bg-white dark:bg-zinc-900 px-4 pt-5 pb-0 sm:p-6 lg:p-8 sm:rounded-md sm:border sm:border-border/50 sm:shadow-xs">
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between gap-6 sm:gap-8">
            {step === 1 ? (
              <div className="space-y-6">
                {/* Company Logo Upload */}
                <div className="flex justify-center">
                  <div className="relative">
                    <button
                      type="button"
                      disabled={isUploadingLogo}
                      onClick={() => logoInputRef.current?.click()}
                      aria-label="Upload company logo"
                      className="relative size-20 rounded-xl border border-dashed border-border/80 bg-slate-50/80 dark:bg-zinc-900/60 hover:border-primary/60 hover:bg-primary/[0.03] transition-colors flex items-center justify-center overflow-hidden cursor-pointer disabled:opacity-60"
                    >
                      {logo ? (
                        <Image
                          src={logo}
                          alt="Company logo"
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <Building2 className="size-7 text-primary/50" />
                      )}
                      {isUploadingLogo && (
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <Loader2 className="size-5 text-white animate-spin" />
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isUploadingLogo}
                      onClick={() => logoInputRef.current?.click()}
                      aria-label={logo ? "Change logo" : "Upload logo"}
                      className="absolute -bottom-1.5 -right-1.5 size-7 rounded-full bg-primary text-white shadow-sm border-2 border-white dark:border-zinc-900 flex items-center justify-center cursor-pointer hover:bg-primary/90 transition-colors"
                    >
                      <Upload className="size-3.5" />
                    </button>

                    {logo && (
                      <button
                        type="button"
                        onClick={() => setLogo("")}
                        aria-label="Remove logo"
                        className="absolute -top-1.5 -right-1.5 size-6 rounded-full bg-white dark:bg-zinc-800 text-muted-foreground hover:text-destructive shadow-sm border border-border/70 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    )}
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </div>

                {/* Floating Fields Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5 pt-1">
                  <FloatingField
                    id="org-name"
                    label="Company / Organization Name *"
                    icon={Building2}
                    placeholder="e.g. Kravy Software Development"
                    value={name}
                    error={errors.name}
                    onChange={(e) => {
                      setName(e.target.value);
                      clearError("name");
                    }}
                    labelBgClassName="bg-white dark:bg-zinc-900"
                    required
                  />

                  <FloatingField
                    id="org-email"
                    label="Company Email *"
                    icon={Mail}
                    type="email"
                    placeholder="hr@company.com"
                    value={email}
                    error={errors.email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError("email");
                    }}
                    labelBgClassName="bg-white dark:bg-zinc-900"
                    required
                  />

                  <FloatingField
                    id="org-phone"
                    label="Phone Number *"
                    icon={Phone}
                    type="tel"
                    inputMode="tel"
                    maxLength={18}
                    placeholder="+91 98765 43210"
                    value={phone}
                    error={errors.phone}
                    onChange={(e) => {
                      const sanitized = e.target.value.replace(/[^\d+\s-]/g, "");
                      setPhone(sanitized);
                      clearError("phone");
                    }}
                    labelBgClassName="bg-white dark:bg-zinc-900"
                    required
                  />

                  <FloatingField
                    id="org-website"
                    label="Website (Optional)"
                    icon={Globe}
                    placeholder="https://company.com"
                    value={website}
                    error={errors.website}
                    onChange={(e) => {
                      setWebsite(e.target.value);
                      clearError("website");
                    }}
                    labelBgClassName="bg-white dark:bg-zinc-900"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Office Location Section */}
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-primary" />
                    <span>Office Geofence</span>
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-5 pt-1">
                    <FloatingField
                      id="office-address"
                      label="Office Address (Optional)"
                      icon={MapPin}
                      placeholder="Building, Street, City"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="lg:col-span-2"
                      labelBgClassName="bg-white dark:bg-zinc-900"
                    />

                    <div className="lg:col-span-2 space-y-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isDetectingLocation}
                        onClick={handleDetectLocation}
                        className={cn(
                          "w-full h-12 rounded-md text-xs font-semibold gap-2 cursor-pointer justify-center transition-colors",
                          latitude && longitude
                            ? "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                            : errors.latitude || errors.longitude
                              ? "border-rose-500/60 bg-rose-500/5 text-rose-600 hover:bg-rose-500/10"
                              : "border-primary/30 text-primary hover:bg-primary/5"
                        )}
                      >
                        {isDetectingLocation ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : latitude && longitude ? (
                          <CheckCircle2 className="size-4" />
                        ) : (
                          <Crosshair className="size-4" />
                        )}
                        <span>
                          {isDetectingLocation
                            ? "Detecting Location..."
                            : latitude && longitude
                              ? "Current Location Captured (Tap to Refresh)"
                              : "Get Current Location *"}
                        </span>
                      </Button>
                      {(errors.latitude || errors.longitude) && !(latitude && longitude) && (
                        <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                          {errors.latitude || errors.longitude}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-5 pt-1">
                    <FloatingField
                      id="office-radius"
                      label="Geofence Radius (meters)"
                      icon={Radar}
                      type="number"
                      min={10}
                      max={5000}
                      placeholder="200"
                      value={radiusMeters}
                      onChange={(e) => setRadiusMeters(e.target.value)}
                      labelBgClassName="bg-white dark:bg-zinc-900"
                    />

                    <FloatingField
                      id="shift-start"
                      label="Shift Start *"
                      icon={Clock}
                      type="time"
                      value={shiftStart}
                      onChange={(e) => setShiftStart(e.target.value)}
                      labelBgClassName="bg-white dark:bg-zinc-900"
                      required
                    />

                    <FloatingField
                      id="shift-end"
                      label="Shift End *"
                      icon={Clock}
                      type="time"
                      value={shiftEnd}
                      onChange={(e) => setShiftEnd(e.target.value)}
                      labelBgClassName="bg-white dark:bg-zinc-900"
                      required
                    />

                    <FloatingField
                      id="grace-period"
                      label="Grace Period (mins)"
                      icon={Clock}
                      type="number"
                      min={0}
                      max={120}
                      placeholder="15"
                      value={gracePeriod}
                      onChange={(e) => setGracePeriod(e.target.value)}
                      labelBgClassName="bg-white dark:bg-zinc-900"
                    />
                  </div>
                </div>

                {/* Weekly Off Days */}
                <div className="space-y-2.5 pt-1">
                  <p className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <CalendarOff className="size-3.5 text-primary" />
                    <span>Weekly Off Days</span>
                  </p>
                  <div className="grid grid-cols-7 gap-2 max-w-xl">
                    {WEEK_DAYS.map((day) => {
                      const active = weeklyOffDays.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => toggleWeeklyOffDay(day.value)}
                          className={cn(
                            "h-11 rounded-md border text-xs font-semibold transition-all cursor-pointer",
                            active
                              ? "bg-primary text-primary-foreground border-primary shadow-xs"
                              : "bg-background text-muted-foreground border-border/70 hover:bg-muted/40"
                          )}
                        >
                          {day.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Footer pinned at bottom */}
            <div className="mt-auto sticky bottom-0 sm:static z-20 -mx-4 px-4 sm:mx-0 sm:px-0 pt-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] sm:pt-8 sm:pb-0 bg-white/95 dark:bg-zinc-900/95 sm:bg-transparent backdrop-blur-sm sm:backdrop-blur-none border-t border-border/40 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="h-11 px-5 rounded-md text-xs font-semibold gap-2 border-border/60 hover:bg-muted cursor-pointer w-full sm:w-auto justify-center"
                >
                  <ArrowLeft className="size-4" />
                  <span>Previous Step</span>
                </Button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {step < 2 ? (
                <Button
                  type="button"
                  onClick={handleNextStep}
                  className="h-11 px-8 rounded-md text-xs font-bold gap-2 shadow-sm bg-primary hover:bg-primary/90 text-white cursor-pointer w-full sm:w-auto justify-center"
                >
                  <span>Proceed to Step 02</span>
                  <ArrowRight className="size-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="h-11 px-9 rounded-md text-xs font-bold gap-2 shadow-md bg-primary hover:bg-primary/90 text-white cursor-pointer w-full sm:w-auto justify-center"
                >
                  {createMutation.isPending ? (
                    <>
                      <Spinner size="sm" className="text-white" />
                      <span>Creating Organization...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Setup</span>
                      <CheckCircle2 className="size-4" />
                    </>
                  )}
                </Button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
