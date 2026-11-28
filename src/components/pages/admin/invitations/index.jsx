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
} from "lucide-react";
import DataTable from "@/components/global/table";
import { Asset } from "@/components/common/Asset";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import InviteMemberSheet from "@/components/sidebar/invite-member-sheet";
import { useOrganization } from "@/store/hooks/useOrganization";
import useNotification from "@/store/hooks/useNotification";

function StatusBadge({ status }) {
  if (status === "ACCEPTED" || status === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
        <CheckCircle2 className="size-3" />
        <span>{status === "ACTIVE" ? "Active" : "Accepted"}</span>
      </span>
    );
  }
  if (status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
        <Clock className="size-3" />
        <span>Pending</span>
      </span>
    );
  }
  if (status === "REVOKED" || status === "INACTIVE" || status === "SUSPENDED") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20">
        <Ban className="size-3" />
        <span>{status === "REVOKED" ? "Revoked" : "Inactive"}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-muted text-muted-foreground border border-border/60">
      <XCircle className="size-3" />
      <span>Expired</span>
    </span>
  );
}

function RoleBadge({ role }) {
  const isAdmin = role === "org:admin";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
        isAdmin
          ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20"
          : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20"
      }`}
    >
      {isAdmin ? <Shield className="size-3" /> : <User className="size-3" />}
      <span>{isAdmin ? "Admin" : "Member"}</span>
    </span>
  );
}

export default function AdminMembersPage() {
  const notify = useNotification();
  const { organization } = useOrganization();
  const [activeView, setActiveView] = useState("members"); // "members" | "invitations"
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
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
        if (active) {
          notify.error(err?.response?.data?.message || "Failed to load organization members");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const handleRoleChange = useCallback(
    async (member, nextRole) => {
      if (!nextRole || nextRole === member.role) return;
      try {
        setUpdatingRoleId(member._id);
        const res = await axios.patch("/api/organization/members", {
          memberId: member._id,
          role: nextRole,
        });
        notify.success(res.data?.message || "Role updated");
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
    return members.filter((m) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          m.name?.toLowerCase().includes(q) ||
          m.email?.toLowerCase().includes(q) ||
          m.phone?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [members, searchQuery]);

  const filteredInvites = useMemo(() => {
    return invites.filter((inv) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const fullName = `${inv.firstName || ""} ${inv.lastName || ""}`.toLowerCase();
        return (
          inv.email?.toLowerCase().includes(q) ||
          fullName.includes(q) ||
          inv.phone?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [invites, searchQuery]);

  const memberColumns = useMemo(
    () => [
      {
        key: "name",
        header: "Member",
        sortable: true,
        render: (row) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <Asset
              src={row.avatar}
              name={row.name}
              className="size-8 rounded-md border border-border/60 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate flex items-center gap-1.5">
                <span className="truncate">{row.name}</span>
                {row.isCurrentUser && (
                  <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-sm bg-muted text-muted-foreground">
                    You
                  </span>
                )}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">{row.email}</p>
            </div>
          </div>
        ),
      },
      {
        key: "role",
        header: "Role",
        sortable: true,
        render: (row) => <RoleBadge role={row.role} />,
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: "joinedAt",
        header: "Joined",
        sortable: true,
        render: (row) => (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {row.joinedAt
              ? new Date(row.joinedAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "—"}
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
              <Select
                value={row.role}
                onValueChange={(val) => handleRoleChange(row, val)}
                disabled={updatingRoleId === row._id}
              >
                <SelectTrigger
                  className={`h-7.5 w-auto min-w-[104px] px-2.5 text-[11px] font-semibold rounded-md border gap-1.5 cursor-pointer shadow-none ${
                    row.role === "org:admin"
                      ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25 hover:bg-violet-500/15"
                      : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25 hover:bg-blue-500/15"
                  }`}
                >
                  <SelectValue>
                    <span className="inline-flex items-center gap-1">
                      {row.role === "org:admin" ? (
                        <Shield className="size-3" />
                      ) : (
                        <User className="size-3" />
                      )}
                      <span>{row.role === "org:admin" ? "Admin" : "Member"}</span>
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="end" className="min-w-[120px] p-1">
                  <SelectItem value="org:admin" className="text-xs cursor-pointer">
                    <span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300 font-medium">
                      <Shield className="size-3" />
                      <span>Admin</span>
                    </span>
                  </SelectItem>
                  <SelectItem value="org:member" className="text-xs cursor-pointer">
                    <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-medium">
                      <User className="size-3" />
                      <span>Member</span>
                    </span>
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
              {fullName ? (
                <p className="text-xs font-semibold text-foreground truncate">{fullName}</p>
              ) : null}
              <p className="text-xs text-muted-foreground truncate">{row.email}</p>
              {row.phone ? (
                <p className="text-[11px] text-muted-foreground/80 truncate">{row.phone}</p>
              ) : null}
            </div>
          );
        },
      },
      {
        key: "role",
        header: "Role",
        sortable: true,
        render: (row) => <RoleBadge role={row.role} />,
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        key: "createdAt",
        header: "Sent",
        sortable: true,
        render: (row) => (
          <div className="text-xs text-muted-foreground whitespace-nowrap">
            <p className="text-foreground font-medium">
              {row.createdAt
                ? new Date(row.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })
                : "—"}
            </p>
            {row.acceptedAt ? (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Accepted{" "}
                {new Date(row.acceptedAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                })}
              </p>
            ) : row.invitedByName ? (
              <p className="text-[11px]">By {row.invitedByName}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        align: "right",
        render: (row) =>
          row.status === "PENDING" ? (
            <div className="flex items-center justify-end gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopyLink(row)}
                className="h-7.5 px-2.5 text-[11px] rounded-md gap-1 cursor-pointer"
              >
                {copiedId === row._id ? (
                  <Check className="size-3 text-emerald-600" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span>{copiedId === row._id ? "Copied" : "Copy Link"}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={revokingId === row._id}
                onClick={() => handleRevoke(row)}
                className="h-7.5 px-2.5 text-[11px] rounded-md text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                Revoke
              </Button>
            </div>
          ) : (
            <span className="text-[11px] text-muted-foreground">—</span>
          ),
      },
    ],
    [copiedId, handleCopyLink, handleRevoke, revokingId]
  );

  return (
    <div className="flex flex-col m-0 sm:m-4 space-y-4 min-w-0 pb-3 sm:pb-6">
      <div className="bg-white dark:bg-zinc-900 p-2.5 sm:p-5 rounded-none sm:rounded-md border-y sm:border border-border/40 shadow-xs space-y-3">
        {/* Aligned Single-Row Toolbar: View Switcher Left, Search + Actions Right */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-muted/60 border border-border/50 w-full md:w-64 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView("members")}
              className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeView === "members"
                  ? "bg-card text-foreground shadow-2xs border border-border/50"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="size-3.5 text-primary" />
              <span>Members</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("invitations")}
              className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeView === "invitations"
                  ? "bg-card text-foreground shadow-2xs border border-border/50"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Mail className="size-3.5 text-primary" />
              <span>Invitations</span>
            </button>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto md:flex-1 md:justify-end min-w-0">
            <div className="relative flex-1 md:flex-initial md:w-64 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder={
                  activeView === "members"
                    ? "Search members by name, email..."
                    : "Search invitations by name, email..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8.5 pl-8.5 pr-8 text-xs bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-md text-gray-800 dark:text-zinc-200 placeholder:text-gray-400 dark:placeholder:text-zinc-500 shadow-2xs transition-all outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground rounded-full cursor-pointer"
                  title="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => fetchAll(true)}
              disabled={isLoading}
              className="size-8.5 rounded-md border-border/60 shadow-2xs cursor-pointer shrink-0"
              title="Refresh"
            >
              <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin text-primary" : ""}`} />
            </Button>

            <Button
              type="button"
              onClick={() => setIsInviteOpen(true)}
              className="h-8.5 px-3 rounded-md text-xs font-semibold gap-1.5 cursor-pointer shrink-0"
            >
              <UserPlus className="size-3.5" />
              <span>Send Invite</span>
            </Button>
          </div>
        </div>

        {activeView === "members" ? (
          <DataTable
            hideToolbar
            columns={memberColumns}
            data={filteredMembers}
            isLoading={isLoading}
            pagination
            pageSize={10}
            emptyState={{
              icon: Users,
              title: "No Members Found",
              description: "Invite team members or administrators to join this organization.",
            }}
            renderMobileCard={(row) => (
              <div className="p-2.5 rounded-md border border-border/50 bg-card flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <Asset
                    src={row.avatar}
                    name={row.name}
                    className="size-9 rounded-md border border-border/60 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate flex items-center gap-1.5">
                      <span className="truncate">{row.name}</span>
                      {row.isCurrentUser && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-sm bg-muted text-muted-foreground shrink-0">
                          You
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">{row.email}</p>
                  </div>
                </div>

                {row.isCurrentUser ? (
                  <RoleBadge role={row.role} />
                ) : (
                  <Select
                    value={row.role}
                    onValueChange={(val) => handleRoleChange(row, val)}
                    disabled={updatingRoleId === row._id}
                  >
                    <SelectTrigger
                      className={`h-7.5 w-auto min-w-[96px] px-2 text-[11px] font-semibold rounded-md border gap-1 cursor-pointer shadow-none shrink-0 ${
                        row.role === "org:admin"
                          ? "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25"
                          : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25"
                      }`}
                    >
                      <SelectValue>
                        <span className="inline-flex items-center gap-1">
                          {row.role === "org:admin" ? (
                            <Shield className="size-3" />
                          ) : (
                            <User className="size-3" />
                          )}
                          <span>{row.role === "org:admin" ? "Admin" : "Member"}</span>
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent align="end" className="min-w-[120px] p-1">
                      <SelectItem value="org:admin" className="text-xs cursor-pointer">
                        <span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300 font-medium">
                          <Shield className="size-3" />
                          <span>Admin</span>
                        </span>
                      </SelectItem>
                      <SelectItem value="org:member" className="text-xs cursor-pointer">
                        <span className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-medium">
                          <User className="size-3" />
                          <span>Member</span>
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}
          />
        ) : (
          <DataTable
            hideToolbar
            columns={inviteColumns}
            data={filteredInvites}
            isLoading={isLoading}
            pagination
            pageSize={10}
            emptyState={{
              icon: Mail,
              title: "No Invitations Found",
              description: "Send an invite to add team members or administrators to your organization.",
            }}
            renderMobileCard={(row) => {
              const fullName = [row.firstName, row.lastName].filter(Boolean).join(" ");
              return (
                <div className="p-3 rounded-md border border-border/60 bg-card space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {fullName ? (
                        <p className="text-xs font-bold text-foreground truncate">{fullName}</p>
                      ) : null}
                      <p className="text-xs text-muted-foreground truncate">{row.email}</p>
                      {row.phone ? (
                        <p className="text-[11px] text-muted-foreground/80">{row.phone}</p>
                      ) : null}
                    </div>
                    <StatusBadge status={row.status} />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                    <RoleBadge role={row.role} />
                    <span>
                      {row.createdAt
                        ? new Date(row.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </span>
                  </div>

                  {row.status === "PENDING" && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyLink(row)}
                        className="w-full h-8 text-[11px] rounded-md gap-1 cursor-pointer"
                      >
                        {copiedId === row._id ? (
                          <Check className="size-3 text-emerald-600" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                        <span>{copiedId === row._id ? "Copied" : "Copy Link"}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={revokingId === row._id}
                        onClick={() => handleRevoke(row)}
                        className="w-full h-8 text-[11px] rounded-md text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        Revoke
                      </Button>
                    </div>
                  )}
                </div>
              );
            }}
          />
        )}
      </div>

      <InviteMemberSheet
        isOpen={isInviteOpen}
        onClose={() => {
          setIsInviteOpen(false);
          fetchAll(false);
        }}
        organizationName={organization?.name}
      />
    </div>
  );
}
