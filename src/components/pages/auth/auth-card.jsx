"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { useQueryClient } from "@tanstack/react-query";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  KeyRound,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useNotification from "@/store/hooks/useNotification";

function OtpBoxesInput({ value = "", onChange, disabled = false }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  const focusBox = (index) => {
    const el = inputsRef.current[index];
    if (el) {
      el.focus();
      el.select?.();
    }
  };

  const handleChange = (index, raw) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    // Handle multi-digit paste or iOS/Android autofill
    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < 6; i++) {
        next[index + i] = cleaned[i];
      }
      onChange(next.join(""));
      focusBox(Math.min(5, index + cleaned.length));
      return;
    }

    const next = [...digits];
    next[index] = cleaned[0];
    onChange(next.join(""));
    if (index < 5) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits];
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = "";
        onChange(next.join(""));
        focusBox(index - 1);
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e) => {
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusBox(Math.min(5, pasted.length - 1));
  };

  return (
    <div className="grid grid-cols-6 gap-2" onPaste={handlePaste}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            inputsRef.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`OTP digit ${i + 1}`}
          className="h-11 sm:h-11 w-full rounded-md border border-border bg-background text-center font-mono text-base font-bold text-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:opacity-60"
        />
      ))}
    </div>
  );
}

const HERO_SLIDES = [
  {
    id: "hero-poppins",
    isCustomHero: true,
    alt: "India's #1 HR & Payroll Management Software - HrBook.in",
  },
  {
    image: "/assets/images/auth-slide-3.avif",
    alt: "Smart Biometric Face Recognition Attendance",
  },
  {
    image: "/assets/images/auth-slide-6.avif",
    alt: "Geofenced Attendance Zone Mapping",
  },
  {
    image: "/assets/images/auth-slide-8.avif",
    alt: "Automated Payroll & Salary Management",
  },
];

function AuthHeroSlider() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full shrink-0 flex flex-col items-center justify-end min-h-[280px] h-[42dvh] max-h-[380px] sm:h-[330px] overflow-hidden select-none bg-white text-foreground">
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeSlide;
        if (slide.isCustomHero) {
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-primary/[0.06] via-white to-white px-6 pt-5 pb-14 text-center overflow-hidden transition-opacity duration-300 ${
                isActive ? "opacity-100 z-[1]" : "opacity-0 pointer-events-none z-0"
              }`}
            >
              <div className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-primary/10 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-12 size-44 rounded-full bg-orange-300/15 blur-3xl" />

              <span className="relative mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                HrBook.in
              </span>

              <h2 className="relative font-sans font-extrabold tracking-tight text-zinc-900 text-[24px] sm:text-[27px] leading-[1.16] max-w-[340px]">
                India&apos;s <span className="text-primary">#1</span> HR &amp; Payroll
                <br />
                Management Software
              </h2>

              <p className="relative mt-2.5 max-w-[290px] text-xs sm:text-[13px] font-medium text-zinc-500 leading-relaxed">
                Smart biometric attendance, geofencing, and automated payroll in one place.
              </p>

              <div className="relative mt-4 flex flex-wrap items-center justify-center gap-1.5">
                {["Biometric", "Geofencing", "Payroll"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-zinc-200/80 bg-zinc-50/90 px-2.5 py-1 text-[10.5px] font-semibold text-zinc-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          );
        }

        return (
          <Image
            key={slide.image}
            src={slide.image}
            alt={slide.alt || "HrBook.in"}
            fill
            priority={idx <= 1}
            loading="eager"
            unoptimized
            aria-hidden={!isActive}
            className={`object-cover object-center transition-opacity duration-300 ${
              isActive ? "opacity-100 z-[1]" : "opacity-0 pointer-events-none z-0"
            }`}
          />
        );
      })}

      {/* Carousel Dots */}
      <div className="relative z-10 mb-5 sm:mb-4 flex items-center gap-1.5 rounded-full bg-black/35 backdrop-blur-sm px-2.5 py-1.5">
        {HERO_SLIDES.map((s, idx) => (
          <button
            key={s.id || s.image}
            type="button"
            onClick={() => setActiveSlide(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all cursor-pointer shadow-xs ${
              idx === activeSlide
                ? "w-5 bg-white"
                : "w-1.5 bg-white/50 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

const GOOGLE_ERROR_MESSAGES = {
  google_not_configured: "Google Sign-In is not configured yet. Please use Email & Password or OTP.",
  google_oauth_failed: "Google Sign-In failed or was cancelled. Please try again.",
  google_email_missing: "Could not read your email from Google account.",
};

export default function AuthCard({ initialMode = "signin" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const notify = useNotification();

  // "signin" | "signup" | "reset"
  const [view, setView] = useState(initialMode);
  // "password" | "otp"
  const [loginMethod, setLoginMethod] = useState("password");

  const inviteToken = searchParams?.get("invite") || "";
  const invitedEmail = searchParams?.get("email") || "";
  const invitedName = searchParams?.get("name") || "";

  const [name, setName] = useState(() => invitedName);
  const [email, setEmail] = useState(() => invitedEmail);
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const urlError = GOOGLE_ERROR_MESSAGES[searchParams?.get("error")] || "";
  const displayedError = errorMsg || urlError;

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const finishAuth = async (message) => {
    await queryClient.invalidateQueries();
    notify.success(message || "Welcome to HrBook.in");
    router.replace("/");
    router.refresh();
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      setIsSubmitting(true);
      await axios.post("/api/auth/login", {
        email,
        password,
        ...(inviteToken ? { inviteToken } : {}),
      });
      await finishAuth("Signed in successfully");
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Invalid email or password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!otpSent) {
      if (name.trim().length < 2) {
        setErrorMsg("Please enter your full name");
        return;
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setErrorMsg("Please enter a valid email address");
        return;
      }
      if (password.length < 6) {
        setErrorMsg("Password must be at least 6 characters long");
        return;
      }
      await handleSendOtp("REGISTER");
      return;
    }

    if (otp.trim().length !== 6) {
      setErrorMsg("Please enter the 6-digit verification code sent to your email");
      return;
    }

    try {
      setIsSubmitting(true);
      await axios.post("/api/auth/otp/verify", {
        name: name.trim(),
        email: email.trim(),
        password,
        otp: otp.trim(),
        purpose: "REGISTER",
        ...(inviteToken ? { inviteToken } : {}),
      });
      await finishAuth("Account created successfully!");
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Could not create account");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendOtp = async (purpose) => {
    setErrorMsg("");
    if (!email.trim()) {
      setErrorMsg("Please enter your email address first");
      return;
    }
    try {
      setIsSubmitting(true);
      await axios.post("/api/auth/otp/send", { email: email.trim(), purpose });
      setOtpSent(true);
      setResendTimer(30);
      notify.success("6-digit verification code sent to your email");
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to send verification code");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtpLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      setIsSubmitting(true);
      await axios.post("/api/auth/otp/verify", {
        email: email.trim(),
        otp: otp.trim(),
        purpose: "LOGIN",
        ...(inviteToken ? { inviteToken } : {}),
      });
      await finishAuth("Signed in with OTP");
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Invalid or expired code");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      setIsSubmitting(true);
      await axios.post("/api/auth/otp/verify", {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
        purpose: "RESET_PASSWORD",
      });
      await finishAuth("Password reset & signed in!");
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to reset password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchToReset = () => {
    setView("reset");
    setOtp("");
    setOtpSent(false);
    setNewPassword("");
    setErrorMsg("");
  };

  const switchBackToSignIn = () => {
    setView("signin");
    setOtp("");
    setOtpSent(false);
    setErrorMsg("");
  };

  return (
    <div className="w-full h-full sm:h-auto sm:flex-initial sm:max-w-md bg-white dark:bg-zinc-900 sm:rounded-md sm:border sm:border-border/70 sm:shadow-sm overflow-hidden flex flex-col">
      {/* Scrollable Content (Hero Slider + Form) */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
        {/* Half-Screen Interactive Hero Slider */}
        <AuthHeroSlider />

        {/* Main White Auth Sheet */}
        <div className="-mt-3 rounded-t-2xl sm:rounded-none sm:mt-0 bg-white dark:bg-zinc-900 px-5 pt-5 pb-4 sm:p-6 flex-1 flex flex-col space-y-4 relative z-10">
        <div className="space-y-4">
          {displayedError && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
              {displayedError}
            </div>
          )}

        {/* SIGN IN VIEW */}
        {view === "signin" && (
          <>
            {/* Method Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-muted/60 border border-border/50">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod("password");
                  setErrorMsg("");
                }}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  loginMethod === "password"
                    ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Lock className="size-3.5" />
                <span>Password</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod("otp");
                  setOtpSent(false);
                  setOtp("");
                  setErrorMsg("");
                }}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  loginMethod === "otp"
                    ? "bg-white dark:bg-zinc-800 text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <KeyRound className="size-3.5" />
                <span>Email OTP</span>
              </button>
            </div>

            {loginMethod === "password" ? (
              <form id="auth-main-form" onSubmit={handlePasswordLogin} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Email Address</Label>
                  <div className="relative">
                    <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="h-11 sm:h-10.5 pl-9.5 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Password</Label>
                    <button
                      type="button"
                      onClick={switchToReset}
                      className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-11 sm:h-10.5 pl-9.5 pr-10 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <form id="auth-main-form" onSubmit={handleVerifyOtpLogin} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Email Address</Label>
                  <div className="relative">
                    <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="h-11 sm:h-10.5 pl-9.5 text-sm sm:text-[13px] rounded-md"
                      disabled={otpSent}
                      required
                    />
                  </div>
                </div>

                {otpSent && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">6-Digit OTP Code</Label>
                      <button
                        type="button"
                        disabled={resendTimer > 0 || isSubmitting}
                        onClick={() => handleSendOtp("LOGIN")}
                        className="text-[11px] font-semibold text-primary disabled:text-muted-foreground hover:underline cursor-pointer"
                      >
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
                      </button>
                    </div>
                    <OtpBoxesInput value={otp} onChange={setOtp} disabled={isSubmitting} />
                  </div>
                )}

                {otpSent && (
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                    }}
                    className="w-full text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Change email address
                  </button>
                )}
              </form>
            )}
          </>
        )}

        {/* SIGN UP VIEW */}
        {view === "signup" && (
          <form id="auth-main-form" onSubmit={handleRegister} className="space-y-3.5">
            {!otpSent ? (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Full Name</Label>
                  <div className="relative">
                    <User className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ajit Kushwaha"
                      className="h-11 sm:h-10.5 pl-9.5 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Work Email</Label>
                  <div className="relative">
                    <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="h-11 sm:h-10.5 pl-9.5 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Password</Label>
                  <div className="relative">
                    <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      className="h-11 sm:h-10.5 pl-9.5 pr-10 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-2.5 rounded-md bg-muted/50 border border-border/60 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">Verification code sent to</p>
                    <p className="font-semibold text-foreground truncate">{email.trim()}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                      setErrorMsg("");
                    }}
                    className="text-[11px] font-semibold text-primary hover:underline shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">6-Digit OTP Code</Label>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={() => handleSendOtp("REGISTER")}
                      className="text-[11px] font-semibold text-primary disabled:text-muted-foreground hover:underline cursor-pointer"
                    >
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
                    </button>
                  </div>
                  <OtpBoxesInput value={otp} onChange={setOtp} disabled={isSubmitting} />
                </div>
              </>
            )}
          </form>
        )}

        {/* RESET PASSWORD VIEW */}
        {view === "reset" && (
          <form id="auth-main-form" onSubmit={handleResetPassword} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Account Email</Label>
              <div className="relative">
                <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="h-11 sm:h-10.5 pl-9.5 text-sm sm:text-[13px] rounded-md"
                  disabled={otpSent}
                  required
                />
              </div>
            </div>

            {otpSent && (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">6-Digit OTP Code</Label>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={() => handleSendOtp("RESET_PASSWORD")}
                      className="text-[11px] font-semibold text-primary disabled:text-muted-foreground hover:underline cursor-pointer"
                    >
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
                    </button>
                  </div>
                  <OtpBoxesInput value={otp} onChange={setOtp} disabled={isSubmitting} />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">New Password</Label>
                  <div className="relative">
                    <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      className="h-11 sm:h-10.5 pl-9.5 pr-10 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={switchBackToSignIn}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer pt-1"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Sign In</span>
            </button>
          </form>
        )}
        </div>
      </div>
      </div>

      {/* Bottom Primary Button + Footer Switch */}
        <div className="shrink-0 bg-white/95 dark:bg-zinc-900/95 sm:bg-transparent border-t sm:border-t-0 border-border/40 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.25)] sm:shadow-none px-5 pt-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] sm:px-6 sm:pb-6 sm:pt-0 z-20 space-y-2.5">
          {view === "signin" && loginMethod === "password" && (
            <Button
              type="submit"
              form="auth-main-form"
              disabled={isSubmitting}
              className="w-full h-11 sm:h-10 rounded-md text-[13px] sm:text-xs font-semibold gap-1.5 cursor-pointer shadow-sm shadow-primary/20 active:scale-[0.99] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          )}

          {view === "signin" && loginMethod === "otp" && !otpSent && (
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSendOtp("LOGIN")}
              className="w-full h-11 sm:h-10 rounded-md text-[13px] sm:text-xs font-semibold gap-1.5 cursor-pointer shadow-sm shadow-primary/20 active:scale-[0.99] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Sending Code...</span>
                </>
              ) : (
                <>
                  <span>Send Login Code</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          )}

          {view === "signin" && loginMethod === "otp" && otpSent && (
            <Button
              type="submit"
              form="auth-main-form"
              disabled={isSubmitting || otp.length !== 6}
              className="w-full h-11 sm:h-10 rounded-md text-[13px] sm:text-xs font-semibold gap-1.5 cursor-pointer shadow-sm shadow-primary/20 active:scale-[0.99] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Sign In</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          )}

          {view === "signup" && (
            <Button
              type="submit"
              form="auth-main-form"
              disabled={isSubmitting || (otpSent && otp.length !== 6)}
              className="w-full h-11 sm:h-10 rounded-md text-[13px] sm:text-xs font-semibold gap-1.5 cursor-pointer shadow-sm shadow-primary/20 active:scale-[0.99] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{otpSent ? "Verifying & Creating..." : "Sending Code..."}</span>
                </>
              ) : (
                <>
                  <span>{otpSent ? "Verify & Create Account" : "Send Verification Code"}</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          )}

          {view === "reset" && !otpSent && (
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSendOtp("RESET_PASSWORD")}
              className="w-full h-11 sm:h-10 rounded-md text-[13px] sm:text-xs font-semibold gap-1.5 cursor-pointer shadow-sm shadow-primary/20 active:scale-[0.99] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Sending Reset Code...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Code</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          )}

          {view === "reset" && otpSent && (
            <Button
              type="submit"
              form="auth-main-form"
              disabled={isSubmitting || otp.length !== 6 || newPassword.length < 6}
              className="w-full h-11 sm:h-10 rounded-md text-[13px] sm:text-xs font-semibold gap-1.5 cursor-pointer shadow-sm shadow-primary/20 active:scale-[0.99] transition-all"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Resetting Password...</span>
                </>
              ) : (
                <>
                  <span>Reset Password &amp; Sign In</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          )}

          {view !== "reset" && (
            <div className="text-center">
              {view === "signin" ? (
                <p className="text-xs text-muted-foreground">
                  Don&apos;t have an account?{" "}
                  <Link
                    href={
                      inviteToken
                        ? `/sign-up?invite=${encodeURIComponent(inviteToken)}${invitedEmail ? `&email=${encodeURIComponent(invitedEmail)}` : ""}`
                        : "/sign-up"
                    }
                    className="font-semibold text-primary hover:underline"
                  >
                    Create Account
                  </Link>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Already have an account?{" "}
                  <Link
                    href={
                      inviteToken
                        ? `/sign-in?invite=${encodeURIComponent(inviteToken)}${invitedEmail ? `&email=${encodeURIComponent(invitedEmail)}` : ""}`
                        : "/sign-in"
                    }
                    className="font-semibold text-primary hover:underline"
                  >
                    Sign In
                  </Link>
                </p>
              )}
            </div>
          )}
        </div>
    </div>
  );
}
