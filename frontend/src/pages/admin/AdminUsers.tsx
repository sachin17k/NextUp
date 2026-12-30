import { useCallback, useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import { api } from "../../api/client";
import type { Domain, TaskAssignment, User } from "../../types";
import {
  Button,
  Card,
  EmptyState,
  FieldLabel,
  FilterPillSelect,
  Input,
  LoadingBlock,
  Modal,
  PageHeader,
  Pill,
  Select,
  StatusBadge,
} from "../../components/ui/primitives";
import { useToast } from "../../components/ui/Toast";
import { usePageMeta } from "../../utils/seo";

export function AdminUsers() {
  usePageMeta("Users — Admin — Task Portal");
  const toast = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userAssignments, setUserAssignments] = useState<TaskAssignment[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ role: "user" });
      if (search.trim()) params.set("search", search.trim());
      if (domainFilter) params.set("domain", domainFilter);
      const [uList, dList] = await Promise.all([
        api.get<User[]>(`/users/?${params.toString()}`),
        api.get<Domain[]>("/domains/"),
      ]);
      setUsers(uList);
      setDomains(dList);
    } finally {
      setLoading(false);
    }
  }, [search, domainFilter]);

  useEffect(() => {
    const t = window.setTimeout(load, 180);
    return () => window.clearTimeout(t);
  }, [load]);

  const openProfile = async (u: User) => {
    setSelectedUser(u);
    setDetailLoading(true);
    try {
      const list = await api.get<TaskAssignment[]>(`/users/${u.id}/assignments/`);
      setUserAssignments(list);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDomainChange = async (userId: number, newDomainId: string) => {
    try {
      const updated = await api.patch<User>(`/users/${userId}/update_domain/`, {
        domain_id: Number(newDomainId),
      });
      setSelectedUser(updated);
      toast.success("Domain updated.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update domain.");
    }
  };

  const handleToggleActive = async (u: User) => {
    try {
      const updated = await api.post<User>(`/users/${u.id}/toggle_active/`);
      setSelectedUser(updated);
      toast.success(updated.is_active ? "Account activated." : "Account deactivated.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update account status.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Users"
        description="Search members, filter by domain, manage assignments, and control account status."
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--text-secondary)" }}
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by username..."
            aria-label="Search users"
            className="pl-9"
          />
        </div>
        <FilterPillSelect
          ariaLabel="Filter users by domain"
          value={domainFilter}
          onChange={setDomainFilter}
          className="w-full sm:w-48"
          options={[
            { value: "", label: "All domains" },
            ...domains.map((d) => ({ value: String(d.id), label: d.name })),
          ]}
        />
      </div>

      {loading ? (
        <LoadingBlock rows={4} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No matching users"
          description="Try adjusting your search or domain filter."
        />
      ) : (
        <Card className="overflow-hidden relative">
          <div
            aria-hidden="true"
            className="h-[2px] w-full"
            style={{
              background: "linear-gradient(90deg, #ec4899 0%, #a855f7 50%, #3b82f6 100%)",
              boxShadow: "0 0 12px rgba(168, 85, 247, 0.5)",
            }}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr
                  className="text-left text-xs font-medium"
                  style={{
                    color: "var(--text-secondary)",
                    backgroundColor: "rgba(168, 85, 247, 0.08)",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <th className="px-5 py-3.5">Username</th>
                  <th className="px-5 py-3.5">Domain</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Tasks</th>
                  <th className="px-5 py-3.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {users.map((u, idx) => {
                  const avatarBg = [
                    "linear-gradient(135deg, #ec4899 0%, #a855f7 100%)",
                    "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
                    "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
                    "linear-gradient(135deg, #22c55e 0%, #0d9488 100%)",
                    "linear-gradient(135deg, #f59e0b 0%, #ec4899 100%)",
                  ][idx % 5];
                  return (
                    <tr
                      key={u.id}
                      onClick={() => openProfile(u)}
                      className="cursor-pointer hover:bg-white/[0.04] transition-colors"
                    >
                      <td className="px-5 py-3.5 font-medium" style={{ color: "var(--text-primary)" }}>
                        <div className="flex items-center gap-3">
                          <span
                            className="h-8 w-8 rounded-full inline-flex items-center justify-center text-xs font-semibold uppercase text-white shrink-0"
                            style={{
                              background: avatarBg,
                              boxShadow: "0 0 12px rgba(168, 85, 247, 0.35)",
                            }}
                          >
                            {u.username.slice(0, 2)}
                          </span>
                          <span>{u.username}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Pill tone="purple">{u.domain_name || "Unassigned"}</Pill>
                      </td>
                      <td className="px-5 py-3.5">
                        {!u.is_active ? (
                          <Pill tone="red">Deactivated</Pill>
                        ) : u.approval_status === "approved" ? (
                          <Pill tone="green">Active</Pill>
                        ) : u.approval_status === "pending" ? (
                          <Pill tone="amber">Pending</Pill>
                        ) : (
                          <Pill tone="red">Rejected</Pill>
                        )}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right tabular-nums"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {u.completed_count}/{u.assigned_count}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right tabular-nums font-semibold"
                        style={{ color: "var(--status-purple-fg)" }}
                      >
                        {u.total_points} pts
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={selectedUser !== null}
        onClose={() => setSelectedUser(null)}
        title={selectedUser ? selectedUser.username : "User profile"}
        description={
          selectedUser
            ? `${selectedUser.completed_count} completed · ${selectedUser.total_points} total pts`
            : ""
        }
        size="lg"
      >
        {selectedUser && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex-1 max-w-xs">
                <FieldLabel htmlFor="user-domain-select">Assigned Domain</FieldLabel>
                <Select
                  id="user-domain-select"
                  value={selectedUser.domain ? String(selectedUser.domain) : ""}
                  onChange={(e) => handleDomainChange(selectedUser.id, e.target.value)}
                >
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                variant={selectedUser.is_active ? "danger" : "success"}
                size="sm"
                onClick={() => handleToggleActive(selectedUser)}
              >
                {selectedUser.is_active ? "Deactivate Account" : "Activate Account"}
              </Button>
            </div>

            <div>
              <h3 className="text-xs font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                Assigned Tasks ({userAssignments.length})
              </h3>
              {detailLoading ? (
                <LoadingBlock rows={2} />
              ) : userAssignments.length === 0 ? (
                <p className="text-xs py-6 text-center" style={{ color: "var(--text-secondary)" }}>
                  No tasks assigned to this user yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {userAssignments.map((a) => (
                    <div
                      key={a.id}
                      className="glass-subcard rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                          {a.task_title}
                        </p>
                        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                          {a.project_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={a.status} overdue={a.is_overdue} />
                        <span className="text-xs font-medium tabular-nums" style={{ color: "var(--text-primary)" }}>
                          {a.points_awarded !== null ? `${a.points_awarded}p` : `${a.max_points}p`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
