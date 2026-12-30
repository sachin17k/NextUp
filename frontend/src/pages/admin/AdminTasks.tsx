import { FormEvent, useCallback, useEffect, useState } from "react";
import { CheckSquare, Columns3, List, Plus } from "lucide-react";
import { api } from "../../api/client";
import type { AssignmentStatus, Domain, Project, TaskAssignment, User } from "../../types";
import {
  formatDateTime,
  STATUS_META,
  STATUS_ORDER,
  todayInput,
  toLocalDateTimeInput,
} from "../../utils/format";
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
  Select,
  StatusBadge,
  Textarea,
} from "../../components/ui/primitives";
import { KanbanBoard } from "../../components/kanban/KanbanBoard";
import { GlassDatePicker } from "../../components/ui/GlassDatePicker";
import { AssignmentDetailModal } from "../shared/AssignmentDetailModal";
import { useToast } from "../../components/ui/Toast";
import { usePageMeta } from "../../utils/seo";

export function AdminTasks() {
  usePageMeta("Tasks — Admin — Task Portal");
  const toast = useToast();

  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [domainFilter, setDomainFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<number | null>(null);

  // Create Task Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    project: "",
    domain: "",
    start_date: todayInput(),
    deadline: toLocalDateTimeInput(),
    max_points: "100",
    daily_penalty: "10",
    assignee_ids: [] as number[],
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (domainFilter) params.set("domain", domainFilter);
      if (statusFilter) params.set("status", statusFilter);
      const query = params.toString() ? `?${params.toString()}` : "";
      const [assigns, projs, doms, usrs] = await Promise.all([
        api.get<TaskAssignment[]>(`/assignments/${query}`),
        api.get<Project[]>("/projects/?status=active"),
        api.get<Domain[]>("/domains/"),
        api.get<User[]>("/users/?role=user&approval_status=approved"),
      ]);
      setAssignments(assigns);
      setProjects(projs);
      setDomains(doms);
      setUsers(usrs.filter((u) => u.is_active));
    } finally {
      setLoading(false);
    }
  }, [domainFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    const firstProj = projects[0];
    setForm({
      title: "",
      description: "",
      project: firstProj ? String(firstProj.id) : "",
      domain: firstProj ? String(firstProj.domain) : domains[0] ? String(domains[0].id) : "",
      start_date: todayInput(),
      deadline: toLocalDateTimeInput(),
      max_points: "100",
      daily_penalty: "10",
      assignee_ids: [],
    });
    setCreateOpen(true);
  };

  const toggleAssignee = (uid: number) => {
    setForm((prev) => ({
      ...prev,
      assignee_ids: prev.assignee_ids.includes(uid)
        ? prev.assignee_ids.filter((id) => id !== uid)
        : [...prev.assignee_ids, uid],
    }));
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.project) {
      toast.error("Select a project first.");
      return;
    }
    if (form.assignee_ids.length === 0) {
      toast.error("Select at least one assignee.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/tasks/", {
        title: form.title.trim(),
        description: form.description.trim(),
        project: Number(form.project),
        domain: Number(form.domain),
        start_date: form.start_date,
        deadline: new Date(form.deadline).toISOString(),
        max_points: Number(form.max_points),
        daily_penalty: Number(form.daily_penalty),
        assignee_ids: form.assignee_ids,
      });
      toast.success(`Task created and assigned to ${form.assignee_ids.length} member(s).`);
      setCreateOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create task.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Assign tasks independently to one or more users and manage review states."
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5 flex-wrap">
          <FilterPillSelect
            ariaLabel="Filter tasks by domain"
            value={domainFilter}
            onChange={setDomainFilter}
            className="min-w-[165px]"
            options={[
              { value: "", label: "All domains" },
              ...domains.map((d) => ({ value: String(d.id), label: d.name })),
            ]}
          />
          <FilterPillSelect
            ariaLabel="Filter tasks by status"
            value={statusFilter}
            onChange={setStatusFilter}
            className="min-w-[175px]"
            options={[
              { value: "", label: "All statuses" },
              ...STATUS_ORDER.map((s) => ({
                value: s,
                label: STATUS_META[s].label,
                dot: STATUS_META[s].dot,
              })),
            ]}
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <div
            className="glass-filter-pill inline-flex rounded-full p-1"
          >
            <button
              type="button"
              aria-label="Board view"
              aria-pressed={viewMode === "board"}
              onClick={() => setViewMode("board")}
              className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-all duration-150"
              style={{
                backgroundColor: viewMode === "board" ? "var(--surface-elevated)" : "transparent",
                color: viewMode === "board" ? "var(--text-primary)" : "var(--text-secondary)",
                boxShadow:
                  viewMode === "board"
                    ? "inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 2px 8px rgba(0, 0, 0, 0.25)"
                    : "none",
              }}
            >
              <Columns3 className="h-3.5 w-3.5" /> Board
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-all duration-150"
              style={{
                backgroundColor: viewMode === "list" ? "var(--surface-elevated)" : "transparent",
                color: viewMode === "list" ? "var(--text-primary)" : "var(--text-secondary)",
                boxShadow:
                  viewMode === "list"
                    ? "inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 2px 8px rgba(0, 0, 0, 0.25)"
                    : "none",
              }}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>
          <Button size="md" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingBlock rows={4} />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title="No task assignments yet"
          description="Create a task and assign it to one or more approved team members."
          action={
            <Button size="sm" onClick={openCreate}>
              Create Task
            </Button>
          }
        />
      ) : viewMode === "board" ? (
        <KanbanBoard
          assignments={assignments}
          isAdmin
          visibleStatuses={
            statusFilter ? [statusFilter as AssignmentStatus] : STATUS_ORDER
          }
          onOpen={(id) => setSelectedAssignmentId(id)}
          onRefresh={load}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr
                  className="text-left text-xs font-medium"
                  style={{
                    color: "var(--text-secondary)",
                    backgroundColor: "var(--surface-secondary)",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {assignments.map((a) => {
                  const meta = STATUS_META[a.status] || STATUS_META.assigned;
                  return (
                    <tr
                      key={a.id}
                      onClick={() => setSelectedAssignmentId(a.id)}
                      className="cursor-pointer hover:bg-[var(--surface-secondary)] transition-colors"
                    >
                      <td className="px-4 py-3.5 font-medium" style={{ color: "var(--text-primary)" }}>
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.dot, boxShadow: `0 0 6px ${meta.dot}` }}
                          />
                          <span>{a.task_title}</span>
                        </span>
                      </td>
                    <td className="px-4 py-3.5" style={{ color: "var(--text-secondary)" }}>
                      {a.assignee_name}
                    </td>
                    <td className="px-4 py-3.5" style={{ color: "var(--text-secondary)" }}>
                      {a.project_name}
                    </td>
                    <td
                      className="px-4 py-3.5 text-xs tabular-nums whitespace-nowrap"
                      style={{
                        color: a.is_overdue ? "var(--status-amber-fg)" : "var(--text-secondary)",
                      }}
                    >
                      {formatDateTime(a.deadline)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={a.status} overdue={a.is_overdue} />
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums font-medium">
                      {a.status === "completed" && a.points_awarded !== null ? (
                        <span style={{ color: "var(--status-green-fg)" }}>
                          {a.points_awarded}/{a.max_points}
                        </span>
                      ) : (
                        <span style={{ color: "var(--text-secondary)" }}>{a.max_points} max</span>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Task Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create & assign task"
        description="Assigning multiple users creates an independent submission, review, and score record for each."
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <FieldLabel htmlFor="task-title" required>
              Task title
            </FieldLabel>
            <Input
              id="task-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Build accessible pagination bar"
            />
          </div>
          <div>
            <FieldLabel htmlFor="task-desc">Description</FieldLabel>
            <Textarea
              id="task-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Outline requirements and acceptance criteria..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="task-project" required>
                Project
              </FieldLabel>
              <Select
                id="task-project"
                required
                value={form.project}
                onChange={(e) => {
                  const pid = e.target.value;
                  const proj = projects.find((p) => String(p.id) === pid);
                  setForm({
                    ...form,
                    project: pid,
                    domain: proj ? String(proj.domain) : form.domain,
                  });
                }}
              >
                {projects.length === 0 ? (
                  <option value="">No active projects</option>
                ) : (
                  projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))
                )}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="task-domain" required>
                Domain
              </FieldLabel>
              <Select
                id="task-domain"
                required
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
              >
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="task-start" required>
                Start date
              </FieldLabel>
              <GlassDatePicker
                id="task-start"
                ariaLabel="Start date"
                required
                value={form.start_date}
                onChange={(val) => setForm({ ...form, start_date: val })}
              />
            </div>
            <div>
              <FieldLabel htmlFor="task-deadline" required>
                Deadline
              </FieldLabel>
              <GlassDatePicker
                id="task-deadline"
                ariaLabel="Deadline"
                includeTime
                required
                value={form.deadline}
                onChange={(val) => setForm({ ...form, deadline: val })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="task-points" required>
                Maximum points
              </FieldLabel>
              <Input
                id="task-points"
                type="number"
                min={0}
                required
                value={form.max_points}
                onChange={(e) => setForm({ ...form, max_points: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel htmlFor="task-penalty" required>
                Daily late penalty
              </FieldLabel>
              <Input
                id="task-penalty"
                type="number"
                min={0}
                required
                value={form.daily_penalty}
                onChange={(e) => setForm({ ...form, daily_penalty: e.target.value })}
              />
            </div>
          </div>

          <div>
            <FieldLabel required>
              Assign to ({form.assignee_ids.length} selected)
            </FieldLabel>
            <div
              className="glass-subcard max-h-44 overflow-y-auto rounded-2xl p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2"
            >
              {users.map((u) => {
                const selected = form.assignee_ids.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAssignee(u.id)}
                    className="glass-choice-pill flex items-center justify-between gap-2 px-4 py-2 rounded-full text-xs text-left"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span className="font-medium truncate">{u.username}</span>
                    <span className="text-[11px] truncate" style={{ color: "var(--text-secondary)" }}>
                      {u.domain_name || "No domain"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create &amp; Assign
            </Button>
          </div>
        </form>
      </Modal>

      <AssignmentDetailModal
        assignmentId={selectedAssignmentId}
        onClose={() => setSelectedAssignmentId(null)}
        onUpdated={load}
      />
    </div>
  );
}
