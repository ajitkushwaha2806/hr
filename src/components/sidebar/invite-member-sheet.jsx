"use client";

import { useState } from "react";
import axios from "axios";
import { UserPlus, Mail, Copy, Check, Loader2, Shield, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import useNotification from "@/store/hooks/useNotification";

export default function InviteMemberSheet({ isOpen, onClose, organizationName }) {
  const notify = useNotification();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("org:member");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const handleResetAndClose = () => {
    setEmail("");
    setRole("org:member");
    setInviteUrl("");
    setCopied(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      notify.error("Please enter a valid email address");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await axios.post("/api/organization/invite", {
        email: cleanEmail,
        role,
      });
      const url = res.data?.data?.inviteUrl || "";
      setInviteUrl(url);
      notify.success(res.data?.message || "Invitation created");
    } catch (err) {
      notify.error(err?.response?.data?.message || "Failed to send invitation");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      notify.success("Invite link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify.error("Could not copy link");
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && handleResetAndClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-border/50 shadow-2xl"
      >
        <SheetHeader className="px-4 sm:px-6 py-3.5 sm:py-4 pr-12 border-b border-border/40 shrink-0">
          <SheetTitle className="text-base sm:text-lg font-bold text-foreground truncate">
            Invite to Organization
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground mt-0.5 truncate">
            {organizationName
              ? `Send an invite link to join ${organizationName}`
              : "Send an invite link to join your organization"}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
            <FloatingField
              label="Email Address *"
              icon={Mail}
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (inviteUrl) setInviteUrl("");
              }}
              placeholder="colleague@company.com"
              className="pt-1"
              required
            />

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Role in Organization</Label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-muted/50 border border-border/60">
                <button
                  type="button"
                  onClick={() => setRole("org:member")}
                  className={`py-2 px-3 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    role === "org:member"
                      ? "bg-card text-foreground shadow-xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <User className="size-3.5" />
                  <span>Member</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("org:admin")}
                  className={`py-2 px-3 rounded-md text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    role === "org:admin"
                      ? "bg-card text-foreground shadow-xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Shield className="size-3.5" />
                  <span>Admin</span>
                </button>
              </div>
            </div>

            {inviteUrl && (
              <div className="p-3 rounded-md bg-emerald-500/8 border border-emerald-500/25 space-y-2">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Invite Link Ready (valid for 7 days)
                </p>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    className="flex-1 min-w-0 h-8.5 px-2.5 text-[11px] font-mono rounded-md border border-border bg-background text-foreground"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    className="h-8.5 px-2.5 rounded-md text-xs shrink-0 cursor-pointer gap-1"
                  >
                    {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 sm:px-6 sm:py-3 border-t border-border/40 bg-muted/20 grid grid-cols-2 gap-2.5 shrink-0 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] sm:pb-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleResetAndClose}
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Close
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10.5 px-4 rounded-md text-xs sm:text-sm font-semibold cursor-pointer gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <UserPlus className="size-3.5" />
                  <span>Send Invite</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
