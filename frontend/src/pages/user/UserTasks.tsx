import { useCallback, useEffect, useState } from "react";
import { Calendar, CheckSquare, Columns3, LayoutGrid } from "lucide-react";
import { api } from "../../api/client";
import type { AssignmentStatus, TaskAssignment } from "../../types";
import { formatDeadlineRelative, STATUS_META, STATUS_ORDER } from "../../utils/format";
import {
  EmptyState,
  LoadingBlock,
  PageHeader,
} from "../../components/ui/primitives";
import { KanbanBoard } from "../../components/kanban/KanbanBoard";
import { AssignmentDetailModal } from "../shared/AssignmentDetailModal";
import { usePageMeta } from "../../utils/seo";

const FILTERS: { value: "all" | AssignmentStatus; label: string }[] = [
  { value: "all", label: "All" },
  ...STATUS_ORDER.map((value) => ({ value, label: STATUS_META[value].label })),
];

export function UserTasks({
  mode = "all",
}: {
  mode?: "all" | "improvements" | "completed";
}) {
  const pageTitle =
    mode === "improvements"
      ? "Improvements"
      : mode === "completed"
      ? "Completed Tasks"
      : "My Tasks";
  const pageDesc =
    mode === "improvements"
      ? "Review admin feedback and resubmit updated work."
      : mode === "completed"
      ? "Approved assignments and final awarded performance points."
      : "Open any task to start work, submit output URLs, comment, or request a decline.";

  usePageMeta(`${pageTitle} — Task Portal`);

  const [assignments, setAssignments] = useState<TaskAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | AssignmentStatus>("all");
  const [viewMode, setViewMode] = useState<"grid" | "board">("grid");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let query = "";
      if (mode === "improvements") query = "?status=improvement_required";
      else if (mode === "completed") query = "?status=completed";
      else if (filter !== "all") query = `?status=${filter}`;

      const list = await api.get<TaskAssignment[]>(`/assignments/${query}`);
      setAssignments(list);
    } finally {
      setLoading(false);
    }
  }, [mode, filter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title={pageTitle}
        description={pageDesc}
        actions={
          mode === "all" ? (
            <div className="glass-filter-pill inline-flex rounded-full p-1">
              <button
                type="button"
                aria-label="Card view"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-all duration-150"
                style={{
                  backgroundColor: viewMode === "grid" ? "var(--surface-elevated)" : "transparent",
                  color: viewMode === "grid" ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
              <button
                type="button"
                aria-label="Board view"
                aria-pressed={viewMode === "board"}
                onClick={() => setViewMode("board")}
                className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-all duration-150"
                style={{
                  backgroundColor: viewMode === "board" ? "var(--surface-elevated)" : "transparent",
                  color: viewMode === "board" ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                <Columns3 className="h-3.5 w-3.5" /> Board
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Oval Glossy Filter Chips for My Tasks */}
      {mode === "all" && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2.5 mb-5">
          {FILTERS.map((f) => {
            const active = filter === f.value;
            const meta = f.value === "all" ? null : STATUS_META[f.value];
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.value)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 ${
                  active ? "text-white" : "glass-filter-pill"
                }`}
                style={
                  active
                    ? {
                        background: meta
                          ? meta.colBg
                          : "linear-gradient(135deg, #ec4899 0%, #a855f7 55%, #3b82f6 100%)",
                        border: "1px solid rgba(255, 255, 255, 0.42)",
                        boxShadow: meta
                          ? `inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 0 20px ${meta.colGlow}`
                          : "inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 0 20px rgba(168, 85, 247, 0.42)",
                      }
                    : meta
                    ? ({ "--pill-glow": meta.dot } as React.CSSProperties)
                    : undefined
                }
              >
                {meta && (
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: active ? "#FFFFFF" : meta.dot,
                      boxShadow: active
                        ? "0 0 8px rgba(255, 255, 255, 0.85)"
                        : `0 0 6px ${meta.dot}`,
                    }}
                  />
                )}
                {f.label}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <LoadingBlock rows={3} />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title="No tasks here"
          description={
            mode === "improvements"
              ? "Great work — no tasks currently require revisions."
              : mode === "completed"
              ? "Approved tasks and earned points will appear here."
              : "No tasks match this filter."
          }
        />
      ) : mode === "all" && viewMode === "board" ? (
        <KanbanBoard
          assignments={assignments}
          isAdmin={false}
          visibleStatuses={filter === "all" ? STATUS_ORDER : [filter]}
          onOpen={(id) => setSelectedId(id)}
          onRefresh={load}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {assignments.map((a) => {
            const meta = STATUS_META[a.status] || STATUS_META.assigned;
            return (
              <div
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(a.id);
                  }
                }}
                className="glass-kanban-col cursor-pointer rounded-2xl p-5 flex flex-col justify-between gap-4 text-white hover:-translate-y-0.5"
                style={{
                  background: meta.colBg,
                  border: `1px solid ${meta.colBorder}`,
                  boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.36), 0 14px 36px ${meta.colGlow}, 0 4px 20px rgba(0, 0, 0, 0.24)`,
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                        style={{
                          backgroundColor: "rgba(255, 255, 255, 0.2)",
                          border: "1px solid rgba(255, 255, 255, 0.34)",
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: "#FFFFFF",
                            boxShadow: "0 0 6px rgba(255, 255, 255, 0.9)",
                          }}
                        />
                        {meta.label}
                      </span>
                      {a.is_overdue && (
                        <span
                          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium text-white"
                          style={{
                            backgroundColor: "rgba(245, 158, 11, 0.36)",
                            border: "1px solid rgba(255, 255, 255, 0.34)",
                          }}
                        >
                          Overdue
                        </span>
                      )}
                    </div>
                    <span
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums shrink-0 text-white"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.16)",
                        border: "1px solid rgba(255, 255, 255, 0.28)",
                      }}
                    >
                      {a.status === "completed" && a.points_awarded !== null
                        ? `${a.points_awarded}/${a.max_points} pts`
                        : `${a.max_points} pts`}
                    </span>
                  </div>

                  <h2 className="text-[15.5px] font-semibold leading-snug text-white">
                    {a.task_title}
                  </h2>
                  <p className="text-xs mt-1 text-white/85">
                    {a.project_name}
                  </p>
                  <p className="text-xs mt-2.5 line-clamp-2 leading-relaxed text-white/85">
                    {a.task_description || "No description provided."}
                  </p>
                </div>

                <div
                  className="pt-3 flex items-center justify-between text-xs tabular-nums text-white/90"
                  style={{
                    borderTop: "1px solid rgba(255, 255, 255, 0.22)",
                  }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-white/85" />
                    {a.status === "completed"
                      ? a.late_days > 0
                        ? `Submitted ${a.late_days}d late`
                        : "Completed on time"
                      : formatDeadlineRelative(a.deadline)}
                  </span>
                  <span
                    className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/25"
                    style={{
                      backgroundColor: "rgba(255, 255, 255, 0.18)",
                      border: "1px solid rgba(255, 255, 255, 0.3)",
                    }}
                  >
                    Open →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AssignmentDetailModal
        assignmentId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={load}
      />
    </div>
  );
}
