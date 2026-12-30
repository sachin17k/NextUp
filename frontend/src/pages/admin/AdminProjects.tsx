import { FormEvent, useCallback, useEffect, useState } from "react";
import { Archive, FolderKanban, Pencil, Plus } from "lucide-react";
import { api } from "../../api/client";
import type { Domain, Project, Task } from "../../types";
import { formatDate, todayInput } from "../../utils/format";
import {
  Button,
  EmptyState,
  FieldLabel,
  FilterPillSelect,
  Input,
  LoadingBlock,
  Modal,
  PageHeader,
  Pill,
  Select,
  Textarea,
} from "../../components/ui/primitives";
import { useToast } from "../../components/ui/Toast";
import { GlassDatePicker } from "../../components/ui/GlassDatePicker";
import { usePageMeta } from "../../utils/seo";

const PROJECT_VARIANTS = ["pink", "blue", "purple", "green", "amber"] as const;

function getProjectVariant(idx: number, total: number) {
  const orderFromOldest = Math.max(0, total - 1 - idx);
  return PROJECT_VARIANTS[orderFromOldest % PROJECT_VARIANTS.length];
}

export function AdminProjects() {
  usePageMeta("Projects — Admin — Task Portal");
  const toast = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");

  // Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    domain: "",
    start_date: todayInput(),
    target_date: todayInput(),
    status: "active",
  });

  // Project Detail Modal
  const [viewProject, setViewProject] = useState<Project | null>(null);
  const [projectTasks, setProjectTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [projs, doms] = await Promise.all([
        api.get<Project[]>(statusFilter ? `/projects/?status=${statusFilter}` : "/projects/"),
        api.get<Domain[]>("/domains/"),
      ]);
      setProjects(projs);
      setDomains(doms);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    const activeDom = domains.find((d) => d.is_active) || domains[0];
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setForm({
      name: "",
      description: "",
      domain: activeDom ? String(activeDom.id) : "",
      start_date: todayInput(),
      target_date: nextMonth,
      status: "active",
    });
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description,
      domain: String(p.domain),
      start_date: p.start_date,
      target_date: p.target_date,
      status: p.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        domain: Number(form.domain),
        start_date: form.start_date,
        target_date: form.target_date,
        status: form.status,
      };
      if (editing) {
        await api.patch(`/projects/${editing.id}/`, payload);
        toast.success("Project updated.");
      } else {
        await api.post("/projects/", payload);
        toast.success("Project created.");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (p: Project) => {
    try {
      await api.post(`/projects/${p.id}/archive/`);
      toast.success(`Archived "${p.name}".`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to archive project.");
    }
  };

  const openProjectDetail = async (p: Project) => {
    setViewProject(p);
    setTasksLoading(true);
    try {
      const tasks = await api.get<Task[]>(`/projects/${p.id}/tasks/`);
      setProjectTasks(tasks);
    } finally {
      setTasksLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Group related tasks by domain and monitor completion progress."
        actions={
          <>
            <FilterPillSelect
              ariaLabel="Filter projects by status"
              value={statusFilter}
              onChange={setStatusFilter}
              className="min-w-[155px]"
              options={[
                { value: "", label: "All statuses" },
                { value: "active", label: "Active", dot: "var(--status-blue-hex)" },
                { value: "completed", label: "Completed", dot: "var(--status-green-hex)" },
                { value: "archived", label: "Archived", dot: "var(--status-assigned-hex)" },
              ]}
            />
            <Button size="md" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          </>
        }
      />

      {loading ? (
        <LoadingBlock rows={3} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects found"
          description="Create a project to start organizing domain tasks."
          action={
            <Button size="sm" onClick={openCreate}>
              Create Project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((p, idx) => {
            const variant = getProjectVariant(idx, projects.length);
            return (
              <div
                key={p.id}
                className={`glass-kpi glass-kpi-${variant} rounded-2xl p-5 flex flex-col justify-between gap-4 text-white`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openProjectDetail(p)}
                      className="text-left min-w-0"
                    >
                      <h2 className="text-[15.5px] font-semibold truncate text-white hover:underline">
                        {p.name}
                      </h2>
                      <p className="text-xs mt-0.5 text-white/85">{p.domain_name}</p>
                    </button>
                    <span
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize shrink-0 text-white"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.2)",
                        border: "1px solid rgba(255, 255, 255, 0.32)",
                      }}
                    >
                      {p.status}
                    </span>
                  </div>

                  <p className="text-xs mt-3 line-clamp-2 leading-relaxed text-white/85">
                    {p.description || "No description provided."}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1.5">
                      <span className="text-white/85">
                        Progress ({p.completed_assignment_count}/{p.assignment_count} assignments)
                      </span>
                      <span className="font-semibold tabular-nums text-white">
                        {p.progress_percent}%
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: "rgba(255, 255, 255, 0.24)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${p.progress_percent}%`,
                          backgroundColor: "#FFFFFF",
                          boxShadow: "0 0 10px rgba(255, 255, 255, 0.65)",
                        }}
                      />
                    </div>
                  </div>

                  <div
                    className="pt-3 flex items-center justify-between gap-2 text-[11px] text-white/85"
                    style={{ borderTop: "1px solid rgba(255, 255, 255, 0.2)" }}
                  >
                    <span className="tabular-nums">Target {formatDate(p.target_date)}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="h-7 w-7 rounded-md inline-flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {p.status !== "archived" && (
                        <button
                          type="button"
                          onClick={() => handleArchive(p)}
                          aria-label={`Archive ${p.name}`}
                          className="h-7 w-7 rounded-md inline-flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit project" : "Create project"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="proj-name" required>
              Project name
            </FieldLabel>
            <Input
              id="proj-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Internal Portal Refresh"
            />
          </div>
          <div>
            <FieldLabel htmlFor="proj-desc">Description</FieldLabel>
            <Textarea
              id="proj-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Briefly describe the project goal..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="proj-domain" required>
                Domain
              </FieldLabel>
              <Select
                id="proj-domain"
                required
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
              >
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} {!d.is_active ? "(Inactive)" : ""}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="proj-status">Status</FieldLabel>
              <Select
                id="proj-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="proj-start" required>
                Start date
              </FieldLabel>
              <GlassDatePicker
                id="proj-start"
                ariaLabel="Start date"
                required
                value={form.start_date}
                onChange={(val) => setForm({ ...form, start_date: val })}
              />
            </div>
            <div>
              <FieldLabel htmlFor="proj-target" required>
                Target date
              </FieldLabel>
              <GlassDatePicker
                id="proj-target"
                ariaLabel="Target date"
                required
                value={form.target_date}
                onChange={(val) => setForm({ ...form, target_date: val })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save Changes" : "Create Project"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Project Detail Modal */}
      <Modal
        open={viewProject !== null}
        onClose={() => setViewProject(null)}
        title={viewProject?.name || "Project details"}
        description={viewProject ? `${viewProject.domain_name} · ${viewProject.task_count} task(s)` : ""}
        size="lg"
      >
        {viewProject && (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {viewProject.description || "No description provided."}
            </p>
            <div>
              <h3 className="text-xs font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                Project Tasks
              </h3>
              {tasksLoading ? (
                <LoadingBlock rows={2} />
              ) : projectTasks.length === 0 ? (
                <p className="text-xs py-6 text-center" style={{ color: "var(--text-secondary)" }}>
                  No tasks created in this project yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {projectTasks.map((t) => (
                    <div
                      key={t.id}
                      className="glass-subcard rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                          {t.title}
                        </p>
                        <p className="text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>
                          {t.completed_count}/{t.assignment_count} completed · {t.max_points} pts max
                        </p>
                      </div>
                      <Pill tone="purple">
                        <span className="tabular-nums">-{t.daily_penalty}/day</span>
                      </Pill>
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
