"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import {
  Mail,
  UserPlus,
  RefreshCw,
  Copy,
  Check,
  XCircle,
  Shield,
  User,
  Clock,
  CheckCircle2,
  Ban,
  Users,
  Search,
  X,
  FileX,
} from "lucide-react";
import DataTable from "@/components/global/table";
import { Asset } from "@/components/common/Asset";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import InviteMemberSheet from "@/components/sidebar/invite-member-sheet";
import { useOrganization } from "@/store/hooks/useOrganization";
import useNotification from "@/store/hooks/useNotification";
import { cn } from "@/lib/utils";

// ─── Badge Helpers ────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  if (status === "ACCEPTED" || status === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
        <CheckCircle2 className="size-3" /><span>{status === "ACTIVE" ? "Active" : "Accepted"}</span>
      </span>
    );
  }
  if (status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
        <Clock className="size-3" /><span>Pending</span>
      </span>
    );
  }
  if (status === "REVOKED" || status === "INACTIVE" || status === "SUSPENDED") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20">
        <Ban className="size-3" /><span>{status === "REVOKED" ? "Revoked" : "Inactive"}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-muted text-muted-foreground border border-border/60">
      <XCircle className="size-3" /><span>Expired</span>
    </span>
  );
}

function RoleBadge({ role }) {
  const isAdmin = role === "org:admin";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${isAdmin ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20" : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20"}`}>
      {isAdmin ? <Shield className="size-3" /> : <User className="size-3" />}
      <span>{isAdmin ? "Admin" : "Member"}</span>
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, colorClass, isLoading }) {
  if (isLoading) {
    return (
      <div className="rounded-md border border-border/50 p-3 flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="h-6 w-10 rounded" />
        </div>
        <Skeleton className="size-7 rounded-md" />
      </div>
    );
  }
  return (
    <div className={cn("rounded-md border p-3 flex items-start justify-between gap-2", colorClass)}>
      <div>
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <p className="text-xl font-bold text-foreground mt-0.5">{value ?? 0}</p>
      </div>
      <div className="size-7 rounded-md bg-background/60 border border-border/50 flex items-center justify-center shrink-0">
        <Icon className="size-3.5 text-muted-foreground" />
      </div>
    </div>
  );
}

// ─── Filter Tab ───────────────────────────────────────────────────────────────
function FilterTab({ tab, isActive, onClick }) {
  return (
    <button
      onClick={() => onClick(tab.value)}
      className={cn(
        "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
        isActive
          ? "bg-white dark:bg-zinc-800 text-foreground shadow-xs border border-border/60"
          : "text-muted-foreground hover:text-foreground hover:bg-white/60 dark:hover:bg-zinc-800/60"
      )}
    >
      {tab.label}
      {tab.count > 0 && (
        <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none", isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          {tab.count}
        </span>
      )}
    </button>
  );
}

export default function AdminMembersPage() {
  const notify = useNotification();
  const { organization } = useOrganization();
  const [activeView, setActiveView] = useState("members");
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [revokingId, setRevokingId] = useState(null);
  const [updatingRoleId, setUpdatingRoleId] = useState(null);

  const fetchAll = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) setIsLoading(true);
        const [membersRes, invitesRes] = await Promise.all([
          axios.get("/api/organization/members"),
          axios.get("/api/organization/invite"),
        ]);
        setMembers(Array.isArray(membersRes.data?.data) ? membersRes.data.data : []);
        setInvites(Array.isArray(invitesRes.data?.data) ? invitesRes.data.data : []);
      } catch (err) {
        notify.error(err?.response?.data?.message || "Failed to load organization members");
      } finally {
        setIsLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      axios.get("/api/organization/members"),
      axios.get("/api/organization/invite"),
    ])
      .then(([membersRes, invitesRes]) => {
        if (active) {
          setMembers(Array.isArray(membersRes.data?.data) ? membersRes.data.data : []);
          setInvites(Array.isArray(invitesRes.data?.data) ? invitesRes.data.data : []);
        }
      })
      .catch((err) => {
        if (active) notify.error(err?.response?.data?.message || "Failed to load organization members");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [notify]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchAll(false);
    setIsRefreshing(false);
  };

  const handleRoleChange = useCallback(
    async (member, newRole) => {
      if (member.role === newRole) return;
      try {
        setUpdatingRoleId(member._id);
        await axios.patch("/api/organization/members", { memberId: member._id, role: newRole });
        notify.success(`Role updated to ${newRole === "org:admin" ? "Admin" : "Member"}`);
        await fetchAll(false);
      } catch (err) {
        notify.error(err?.response?.data?.message || "Failed to update role");
      } finally {
        setUpdatingRoleId(null);
      }
    },
    [fetchAll, notify]
  );

  const handleCopyLink = useCallback(
    async (invite) => {
      if (!invite?.inviteUrl) return;
      try {
        await navigator.clipboard.writeText(invite.inviteUrl);
        setCopiedId(invite._id);
        notify.success("Invite link copied");
        setTimeout(() => setCopiedId(null), 2000);
      } catch {
        notify.error("Could not copy invite link");
      }
    },
    [notify]
  );

  const handleRevoke = useCallback(
    async (invite) => {
      try {
        setRevokingId(invite._id);
        await axios.delete(`/api/organization/invite?id=${encodeURIComponent(invite._id)}`);
        notify.success(`Revoked invite for ${invite.email}`);
        await fetchAll(false);
      } catch (err) {
        notify.error(err?.response?.data?.message || "Failed to revoke invitation");
      } finally {
        setRevokingId(null);
      }
    },
    [fetchAll, notify]
  );

  const filteredMembers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name?.toLowerCase().includes(q) ||
        m.email?.toLowerCase().includes(q) ||
        m.phone?.toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  const filteredInvites = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return invites;
    const fullName = (inv) => `${inv.firstName || ""} ${inv.lastName || ""}`.toLowerCase();
    return invites.filter(
      (inv) =>
        inv.email?.toLowerCase().includes(q) ||
        fullName(inv).includes(q) ||
        inv.phone?.toLowerCase().includes(q)
    );
  }, [invites, searchQuery]);

  // Stats
  const stats = useMemo(() => {
    const totalMembers = members.length;
    const admins = members.filter((m) => m.role === "org:admin").length;
    const pendingInvites = invites.filter((i) => i.status === "PENDING").length;
    const totalInvites = invites.length;
    return { totalMembers, admins, pendingInvites, totalInvites };
  }, [members, invites]);

  // View tabs
  const viewTabs = useMemo(
    () => [
      { value: "members", label: "Members", count: members.length },
      { value: "invitations", label: "Invitations", count: invites.length },
    ],
    [members.length, invites.length]
  );

  // ─── Desktop Columns ────────────────────────────────────────────────────────
  const memberColumns = useMemo(
    () => [
      {
        key: "name",
        header: "Member",
        sortable: true,
        render: (row) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <Asset src={row.avatar} name={row.name} className="size-8 rounded-md border border-border/60 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate flex items-center gap-1.5">
                <span className="truncate">{row.name}</span>
                {row.isCurrentUser && (
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground shrink-0">You</span>
                )}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">{row.email}</p>
            </div>
          </div>
        ),
      },
      { key: "role", header: "Role", sortable: true, render: (row) => <RoleBadge role={row.role} /> },
      { key: "status", header: "Status", sortable: true, render: (row) => <StatusBadge status={row.status} /> },
      {
        key: "joinedAt",
        header: "Joined",
        sortable: true,
        render: (row) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {row.joinedAt ? new Date(row.joinedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (row) =>
          row.isCurrentUser ? (
            <span className="text-[11px] text-muted-foreground">—</span>
          ) : (
            <div className="flex justify-end">
              <Select value={row.role} onValueChange={(val) => handleRoleChange(row, val)} disabled={updatingRoleId === row._id}>
                <SelectTrigger className={`h-7.5 w-auto min-w-[104px] px-2.5 text-[11px] font-semibold rounded-md border gap-1.5 cursor-pointer shadow-none ${row.role === "org:admin" ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25 hover:bg-violet-500/15" : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25 hover:bg-blue-500/15"}`}>
                  <SelectValue>
                    <span className="inline-flex items-center gap-1">
                      {row.role === "org:admin" ? <Shield className="size-3" /> : <User className="size-3" />}
                      <span>{row.role === "org:admin" ? "Admin" : "Member"}</span>
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end" className="min-w-[120px] p-1">
                  <SelectItem value="org:admin" className="text-xs cursor-pointer">
                    <span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300 font-medium"><Shield className="size-3" /><span>Admin</span></span>
                  </SelectItem>
                  <SelectItem value="org:member" className="text-xs cursor-pointer">
                    <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-medium"><User className="size-3" /><span>Member</span></span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          ),
      },
    ],
    [handleRoleChange, updatingRoleId]
  );

  const inviteColumns = useMemo(
    () => [
      {
        key: "email",
        header: "Invitee",
        sortable: true,
        render: (row) => {
          const fullName = [row.firstName, row.lastName].filter(Boolean).join(" ");
          return (
            <div className="min-w-0">
              {fullName ? <p className="text-xs font-semibold text-foreground truncate">{fullName}</p> : null}
              <p className="text-xs text-muted-foreground truncate">{row.email}</p>
              {row.phone ? <p className="text-[11px] text-muted-foreground/80 truncate">{row.phone}</p> : null}
            </div>
          );
        },
      },
      { key: "role", header: "Role", sortable: true, render: (row) => <RoleBadge role={row.role} /> },
      { key: "status", header: "Status", sortable: true, render: (row) => <StatusBadge status={row.status} /> },
      {
        key: "createdAt",
        header: "Invited On",
        sortable: true,
        render: (row) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {row.createdAt ? new Date(row.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (row) =>
          row.status === "PENDING" ? (
            <div className="flex items-center justify-end gap-1.5">
              <Button type="button" variant="outline" size="sm" onClick={() => handleCopyLink(row)} className="h-7 px-2.5 rounded-md text-[11px] gap-1 cursor-pointer">
                {copiedId === row._id ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                <span>{copiedId === row._id ? "Copied" : "Copy"}</span>
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={revokingId === row._id} onClick={() => handleRevoke(row)} className="h-7 px-2.5 rounded-md text-[11px] text-rose-600 hover:text-rose-700 border-rose-500/40 hover:bg-rose-500/10 cursor-pointer">
                Revoke
              </Button>
            </div>
          ) : (
            <span className="text-[11px] text-muted-foreground">—</span>
          ),
      },
    ],
    [handleCopyLink, handleRevoke, copiedId, revokingId]
  );

  // ─── Mobile Card: Members ────────────────────────────────────────────────────
  const renderMobileMemberCards = () => {
    if (isLoading) {
      return Array.from({ length: 3 }).map((_, i) => (
        <div key={`skel-${i}`} className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5"><Skeleton className="size-9 rounded-md" /><div className="space-y-1.5"><Skeleton className="h-3 w-28 rounded" /><Skeleton className="h-2.5 w-20 rounded" /></div></div>
            <Skeleton className="h-5 w-16 rounded-md" />
          </div>
          <div className="flex gap-2 pt-2 border-t border-border/40"><Skeleton className="h-5 w-16 rounded-md" /><Skeleton className="h-5 w-16 rounded-md" /></div>
        </div>
      ));
    }
    if (filteredMembers.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center"><FileX className="size-5 text-muted-foreground/60" /></div>
          <div className="text-center"><p className="text-sm font-semibold text-foreground/80">No members found</p><p className="text-xs text-muted-foreground mt-0.5">No members match your search.</p></div>
        </div>
      );
    }
    return filteredMembers.map((row) => (
      <div key={row._id} className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Asset src={row.avatar} name={row.name} className="size-9 rounded-md border border-border/60 shrink-0 shadow-2xs" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate flex items-center gap-1.5">
                <span className="truncate">{row.name}</span>
                {row.isCurrentUser && <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground shrink-0">You</span>}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">{row.email}</p>
            </div>
          </div>
          <StatusBadge status={row.status} />
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-border/40">
          <RoleBadge role={row.role} />
          {!row.isCurrentUser && (
            <Select value={row.role} onValueChange={(val) => handleRoleChange(row, val)} disabled={updatingRoleId === row._id}>
              <SelectTrigger className={`h-7 w-auto min-w-[90px] px-2 text-[11px] font-semibold rounded-md border gap-1 cursor-pointer shadow-none ${row.role === "org:admin" ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25" : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25"}`}>
                <SelectValue>
                  <span className="inline-flex items-center gap-1">
                    {row.role === "org:admin" ? <Shield className="size-3" /> : <User className="size-3" />}
                    <span>{row.role === "org:admin" ? "Admin" : "Member"}</span>
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[120px] p-1">
                <SelectItem value="org:admin" className="text-xs cursor-pointer"><span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300 font-medium"><Shield className="size-3" /><span>Admin</span></span></SelectItem>
                <SelectItem value="org:member" className="text-xs cursor-pointer"><span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-medium"><User className="size-3" /><span>Member</span></span></SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
    ));
  };

  // ─── Mobile Card: Invitations ────────────────────────────────────────────────
  const renderMobileInviteCards = () => {
    if (isLoading) {
      return Array.from({ length: 3 }).map((_, i) => (
        <div key={`skel-inv-${i}`} className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5">
          <div className="flex items-start justify-between gap-2"><div className="space-y-1.5"><Skeleton className="h-3 w-28 rounded" /><Skeleton className="h-2.5 w-36 rounded" /></div><Skeleton className="h-5 w-16 rounded-md" /></div>
          <div className="flex gap-2 pt-2 border-t border-border/40"><Skeleton className="h-5 w-16 rounded-md" /></div>
        </div>
      ));
    }
    if (filteredInvites.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <div className="size-12 rounded-full bg-muted/50 flex items-center justify-center"><Mail className="size-5 text-muted-foreground/60" /></div>
          <div className="text-center"><p className="text-sm font-semibold text-foreground/80">No Invitations Found</p><p className="text-xs text-muted-foreground mt-0.5">Send an invite to add team members or administrators.</p></div>
        </div>
      );
    }
    return filteredInvites.map((row) => {
      const fullName = [row.firstName, row.lastName].filter(Boolean).join(" ");
      return (
        <div key={row._id} className="p-3.5 rounded-md border border-border/60 bg-white dark:bg-zinc-900/60 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {fullName ? <p className="text-xs font-bold text-foreground truncate">{fullName}</p> : null}
              <p className="text-xs text-muted-foreground truncate">{row.email}</p>
              {row.phone ? <p className="text-[11px] text-muted-foreground/80">{row.phone}</p> : null}
            </div>
            <StatusBadge status={row.status} />
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40">
            <RoleBadge role={row.role} />
            <span className="text-[11px] text-muted-foreground">
              {row.createdAt ? new Date(row.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
            </span>
          </div>
          {row.status === "PENDING" && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <Button type="button" variant="outline" size="sm" onClick={() => handleCopyLink(row)} className="h-8 rounded-md text-[11px] gap-1.5 cursor-pointer">
                {copiedId === row._id ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                <span>{copiedId === row._id ? "Copied!" : "Copy Link"}</span>
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={revokingId === row._id} onClick={() => handleRevoke(row)} className="h-8 rounded-md text-[11px] text-rose-600 hover:text-rose-700 border-rose-500/40 hover:bg-rose-500/10 cursor-pointer">
                Revoke
              </Button>
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col m-0 sm:m-4 min-w-0 pb-4">
      <div className="bg-white dark:bg-zinc-900 p-3 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/50 shadow-xs space-y-4 min-w-0">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 sm:size-10 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <Users className="size-4.5 sm:size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-foreground leading-tight">Members</h2>
              <p className="text-[11px] text-muted-foreground truncate">Manage organization members and invitations</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading || isRefreshing} className="h-8 w-8 p-0 rounded-md border-border/60 cursor-pointer">
              <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
            </Button>
            <Button onClick={() => setIsInviteOpen(true)} size="sm" className="h-8 px-3 rounded-md text-xs font-semibold cursor-pointer shadow-xs bg-primary hover:bg-primary/90 text-white gap-1.5">
              <UserPlus className="size-3.5" />
              <span className="hidden sm:inline">Send Invite</span>
              <span className="sm:hidden">Invite</span>
            </Button>
          </div>
        </div>

        {/* ── Stat Cards ───────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <StatCard label="Total Members" value={stats.totalMembers} icon={Users} colorClass="border-slate-500/20 bg-slate-500/5" isLoading={isLoading} />
          <StatCard label="Admins" value={stats.admins} icon={Shield} colorClass="border-violet-500/20 bg-violet-500/5" isLoading={isLoading} />
          <StatCard label="Pending Invites" value={stats.pendingInvites} icon={Clock} colorClass="border-amber-500/20 bg-amber-500/5" isLoading={isLoading} />
          <StatCard label="Total Invites" value={stats.totalInvites} icon={Mail} colorClass="border-blue-500/20 bg-blue-500/5" isLoading={isLoading} />
        </div>

        {/* ── View Tabs ────────────────────────────────────────────────────── */}
        <div className="flex gap-1 overflow-x-auto rounded-md border border-border/50 bg-slate-50/50 dark:bg-zinc-800/50 p-1">
          {viewTabs.map((tab) => (
            <FilterTab key={tab.value} tab={tab} isActive={activeView === tab.value} onClick={setActiveView} />
          ))}
        </div>

        {/* ── Search ───────────────────────────────────────────────────────── */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={activeView === "members" ? "Search members..." : "Search invitations..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-8.5 text-xs rounded-md border-border/60 bg-muted/30"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted cursor-pointer">
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* ── Mobile Cards ─────────────────────────────────────────────────── */}
        <div className="sm:hidden space-y-2.5">
          {activeView === "members" ? renderMobileMemberCards() : renderMobileInviteCards()}
        </div>

        {/* ── Desktop Table ─────────────────────────────────────────────────── */}
        <div className="hidden sm:block">
          {activeView === "members" ? (
            <DataTable
              columns={memberColumns}
              data={filteredMembers}
              isLoading={isLoading}
              pagination
              pageSize={10}
              emptyState={{ icon: <Users className="size-6 text-muted-foreground" />, title: "No Members Found", description: "No members match your search criteria." }}
            />
          ) : (
            <DataTable
              columns={inviteColumns}
              data={filteredInvites}
              isLoading={isLoading}
              pagination
              pageSize={10}
              emptyState={{ icon: <Mail className="size-6 text-muted-foreground" />, title: "No Invitations Found", description: "Send an invite to add team members or administrators to your organization." }}
            />
          )}
        </div>
      </div>

      <InviteMemberSheet
        isOpen={isInviteOpen}
        onClose={() => { setIsInviteOpen(false); fetchAll(false); }}
        organizationName={organization?.name}
      />
    </div>
  );
}
