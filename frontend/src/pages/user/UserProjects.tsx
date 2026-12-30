import { useCallback, useEffect, useState } from "react";
import { FolderKanban } from "lucide-react";
import { api } from "../../api/client";
import type { Project, TaskAssignment } from "../../types";
import { formatDate } from "../../utils/format";
import {
  EmptyState,
  LoadingBlock,
  Modal,
  PageHeader,
  StatusBadge,
} from "../../components/ui/primitives";
import { AssignmentDetailModal } from "../shared/AssignmentDetailModal";
import { usePageMeta } from "../../utils/seo";

const PROJECT_VARIANTS = ["pink", "blue", "purple", "green", "amber"] as const;

function getProjectVariant(idx: number, total: number) {
  const orderFromOldest = Math.max(0, total - 1 - idx);
  return PROJECT_VARIANTS[orderFromOldest % PROJECT_VARIANTS.length];
}

export function UserProjects() {
  usePageMeta("My Projects — Task Portal");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectAssignments, setProjectAssignments] = useState<TaskAssignment[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.get<Project[]>("/projects/");
      setProjects(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openProject = async (p: Project) => {
    setSelectedProject(p);
    setTasksLoading(true);
    try {
      const list = await api.get<TaskAssignment[]>(`/projects/${p.id}/tasks/`);
      setProjectAssignments(list);
    } finally {
      setTasksLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My Projects"
        description="Projects containing tasks assigned to you."
      />

      {loading ? (
        <LoadingBlock rows={3} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects yet"
          description="Once an administrator assigns you a task, its project will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((p, idx) => {
            const variant = getProjectVariant(idx, projects.length);
            return (
              <div
                key={p.id}
                onClick={() => openProject(p)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openProject(p);
                  }
                }}
                className={`glass-kpi glass-kpi-${variant} cursor-pointer rounded-2xl p-5 flex flex-col justify-between gap-4 text-white`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[15.5px] font-semibold text-white">{p.name}</h2>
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
                  <p className="text-xs mt-1 text-white/85">{p.domain_name}</p>
                  <p className="text-xs mt-3 line-clamp-2 leading-relaxed text-white/85">
                    {p.description || "No description provided."}
                  </p>
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-white/85">
                      Your progress ({p.completed_assignment_count}/{p.assignment_count})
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
                  <p className="text-[11px] tabular-nums text-white/85">
                    Target {formatDate(p.target_date)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={selectedProject !== null}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.name || "Project"}
        description={selectedProject ? `${selectedProject.domain_name}` : ""}
        size="lg"
      >
        {selectedProject && (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {selectedProject.description || "No description provided."}
            </p>
            <h3 className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
              Your Tasks in This Project
            </h3>
            {tasksLoading ? (
              <LoadingBlock rows={2} />
            ) : projectAssignments.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: "var(--text-secondary)" }}>
                No tasks assigned to you in this project.
              </p>
            ) : (
              <div className="space-y-2">
                {projectAssignments.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAssignmentId(a.id)}
                    className="glass-subcard w-full text-left rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all hover:brightness-110"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                        {a.task_title}
                      </p>
                      <p className="text-xs tabular-nums" style={{ color: "var(--text-secondary)" }}>
                        {a.max_points} pts max
                      </p>
                    </div>
                    <StatusBadge status={a.status} overdue={a.is_overdue} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <AssignmentDetailModal
        assignmentId={selectedAssignmentId}
        onClose={() => setSelectedAssignmentId(null)}
        onUpdated={() => {
          load();
          if (selectedProject) openProject(selectedProject);
        }}
      />
    </div>
  );
}
