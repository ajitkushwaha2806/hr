"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import axios from "axios";
import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  LogOut,
  Shield,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/provider/auth";
import useNotification from "@/store/hooks/useNotification";

export default function AcceptInvitePage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const notify = useNotification();
  const { user, isLoaded, isSignedIn, signOut } = useAuthUser();

  const token = String(params?.token || "");
  const [invite, setInvite] = useState(null);
  const [isLoadingInvite, setIsLoadingInvite] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    axios
      .get(`/api/organization/invite/${encodeURIComponent(token)}`)
      .then((res) => {
        if (!cancelled) {
          setInvite(res.data?.data || null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err?.response?.data?.message || "Invitation link is invalid or expired.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingInvite(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleAccept = async () => {
    try {
      setIsAccepting(true);
      const res = await axios.post(`/api/organization/invite/${encodeURIComponent(token)}`);
      const role = String(res.data?.data?.role || invite?.role || "").toLowerCase();
      await queryClient.invalidateQueries();
      notify.success(`Joined ${invite?.organizationName || "organization"}!`);
      router.replace(role.includes("admin") ? "/admin/dashboard" : "/employee/dashboard");
      router.refresh();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to accept invitation");
    } finally {
      setIsAccepting(false);
    }
  };

  if (isLoadingInvite || !isLoaded) {
    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center bg-slate-50/70 dark:bg-zinc-950 p-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Loading invitation...</span>
        </div>
      </div>
    );
  }

  const isPending = invite?.status === "PENDING";
  const hasIssue = Boolean(errorMsg) || !isPending;
  const emailMismatch =
    isSignedIn &&
    invite?.email &&
    user?.email &&
    user.email.toLowerCase().trim() !== invite.email.toLowerCase().trim();

  const isAdminRole = invite?.role === "org:admin";
  const roleLabel = isAdminRole ? "Administrator" : "Team Member";
  const businessName = invite?.organizationName || "HrBook.in";
  const hasCustomLogo = Boolean(
    invite?.organizationLogo &&
      invite.organizationLogo !== "/assets/icons/logo.png" &&
      !invite.organizationLogo.includes("hrbook-logo")
  );
  const fullName = [invite?.firstName, invite?.lastName].filter(Boolean).join(" ");
  const signUpHref = `/sign-up?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(invite?.email || "")}${fullName ? `&name=${encodeURIComponent(fullName)}` : ""}`;
  const signInHref = `/sign-in?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(invite?.email || "")}`;

  return (
    <div className="min-h-[100dvh] w-full bg-slate-50/70 dark:bg-zinc-950 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 pt-safe min-h-14 w-full border-b border-border/50 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 py-2 min-w-0">
          <div className={`size-9 rounded-md overflow-hidden border border-border/50 shrink-0 ${hasCustomLogo ? "bg-white" : "bg-primary"}`}>
            <Image
              src={hasCustomLogo ? invite.organizationLogo : "/assets/icons/hrbook-logo.png?v=2"}
              alt={businessName}
              width={36}
              height={36}
              className="size-full object-cover"
              unoptimized
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground tracking-tight truncate">{businessName}</p>
            <p className="text-[11px] text-muted-foreground truncate">Team Invitation</p>
          </div>
        </div>

        {isSignedIn ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={async () => {
              await signOut();
              router.replace("/sign-in");
            }}
            className="h-8.5 px-2.5 rounded-md text-xs font-semibold text-muted-foreground hover:text-foreground gap-1.5 cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>Sign Out</span>
          </Button>
        ) : (
          <Link href="/sign-in">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8.5 px-2.5 rounded-md text-xs font-semibold text-primary hover:text-primary hover:bg-primary/8 cursor-pointer"
            >
              Sign In
            </Button>
          </Link>
        )}
      </header>

      <div className="flex-1 flex flex-col sm:items-center sm:justify-center sm:p-6">
        <div className="flex-1 sm:flex-initial w-full sm:max-w-md bg-white dark:bg-zinc-900 sm:rounded-md sm:border sm:border-border/70 sm:shadow-sm flex flex-col justify-between sm:overflow-hidden">
          <div className="flex-1 flex flex-col justify-center px-5 py-8 sm:p-6 space-y-6">
            {/* Hero Icon + Title */}
            <div className="flex flex-col items-center text-center space-y-3">
              {hasIssue ? (
                <div className="size-14 rounded-md flex items-center justify-center bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <AlertCircle className="size-7" />
                </div>
              ) : hasCustomLogo ? (
                <div className="size-16 rounded-md overflow-hidden border border-border/60 bg-white shadow-2xs shrink-0">
                  <Image
                    src={invite.organizationLogo}
                    alt={businessName}
                    width={64}
                    height={64}
                    className="size-full object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="size-14 rounded-md flex items-center justify-center bg-primary/10 text-primary">
                  <Building2 className="size-7" />
                </div>
              )}

              <div className="space-y-1 min-w-0 max-w-full">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {hasIssue ? "Invitation Unavailable" : "You're Invited to Join"}
                </p>
                <h1 className="text-xl font-bold text-foreground tracking-tight truncate">
                  {businessName}
                </h1>
                {invite?.invitedByName && !hasIssue && (
                  <p className="text-xs text-muted-foreground">
                    Invited by <strong className="text-foreground font-semibold">{invite.invitedByName}</strong>
                  </p>
                )}
              </div>
            </div>

            {hasIssue ? (
              <div className="p-3.5 rounded-md bg-rose-500/8 text-center space-y-1">
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {errorMsg || `This invitation is ${String(invite?.status || "invalid").toLowerCase()}.`}
                </p>
                <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 leading-relaxed">
                  Please ask your organization administrator to send you a new invitation link.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-md bg-muted/40 divide-y divide-border/40 text-xs">
                  {fullName && (
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Invitee</span>
                      <span className="font-semibold text-foreground truncate">{fullName}</span>
                    </div>
                  )}
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Email</span>
                    <span className="font-semibold text-foreground truncate">{invite.email}</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Role</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                        isAdminRole
                          ? "bg-violet-500/12 text-violet-700 dark:text-violet-300"
                          : "bg-primary/12 text-primary"
                      }`}
                    >
                      {isAdminRole ? <Shield className="size-3" /> : <User className="size-3" />}
                      <span>{roleLabel}</span>
                    </span>
                  </div>
                </div>

                {isSignedIn && emailMismatch && (
                  <div className="p-3 rounded-md bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 leading-relaxed text-center">
                    You are signed in as <strong>{user.email}</strong>. Sign out to continue with{" "}
                    <strong>{invite.email}</strong>.
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="px-5 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pb-6 sm:pt-0 space-y-2.5">
            {hasIssue ? (
              <Link href={isSignedIn ? "/" : "/sign-in"} className="block">
                <Button
                  type="button"
                  className="w-full h-11 sm:h-10.5 rounded-md text-xs sm:text-sm font-semibold gap-1.5 cursor-pointer"
                >
                  <span>{isSignedIn ? "Go to Dashboard" : "Go to Sign In"}</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </Link>
            ) : isSignedIn ? (
              emailMismatch ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    await signOut();
                    router.replace(signUpHref);
                  }}
                  className="w-full h-11 sm:h-10.5 rounded-md text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <LogOut className="size-3.5" />
                  <span>Sign Out &amp; Continue</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleAccept}
                  disabled={isAccepting}
                  className="w-full h-11 sm:h-10.5 rounded-md text-xs sm:text-sm font-semibold gap-1.5 cursor-pointer"
                >
                  {isAccepting ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Joining Organization...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-3.5" />
                      <span>Accept &amp; Join {invite.organizationName}</span>
                    </>
                  )}
                </Button>
              )
            ) : (
              <>
                <Link href={signUpHref} className="block">
                  <Button
                    type="button"
                    className="w-full h-11 sm:h-10.5 rounded-md text-xs sm:text-sm font-semibold gap-1.5 cursor-pointer"
                  >
                    <span>Register &amp; Join {businessName}</span>
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
                <p className="text-center text-xs text-muted-foreground">
                  Already have an account?{" "}
                  <Link href={signInHref} className="font-semibold text-primary hover:underline">
                    Sign In
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
