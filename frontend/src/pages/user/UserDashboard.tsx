import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  ListTodo,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import type { UserDashboardData } from "../../types";
import { formatDeadlineRelative, formatRelativeTime, STATUS_META } from "../../utils/format";
import {
  Card,
  LoadingBlock,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../../components/ui/primitives";
import { AssignmentDetailModal } from "../shared/AssignmentDetailModal";
import { usePageMeta } from "../../utils/seo";

export function UserDashboard() {
  usePageMeta("Dashboard — Next up");
  const { user, refreshUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const [data, setData] = useState<UserDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<UserDashboardData>("/dashboard/user/");
      setData(res);
      refreshUser();
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !data) {
    return (
      <div>
        <PageHeader
          title="Dashboard"
          description="Track your active assignments, pending reviews, and earned performance points."
        />
        <LoadingBlock rows={4} />
      </div>
    );
  }

  const { summary } = data;
  const completionRate =
    summary.assigned_tasks > 0
      ? Math.round((summary.completed_tasks / summary.assigned_tasks) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <div
        className="glass-subcard inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium"
        style={{
          boxShadow: isDark
            ? "0 0 18px rgba(168, 85, 247, 0.18)"
            : "0 4px 14px rgba(124, 58, 237, 0.1)",
        }}
      >
        <Sparkles
          className="h-3.5 w-3.5 shrink-0"
          style={{ color: isDark ? "#f472b6" : "#db2777" }}
        />
        <span style={{ color: "var(--text-secondary)" }}>{greeting},</span>
        <span
          className="font-semibold bg-clip-text text-transparent"
          style={{
            backgroundImage: isDark
              ? "linear-gradient(90deg, #f472b6 0%, #c084fc 50%, #38bdf8 100%)"
              : "linear-gradient(90deg, #db2777 0%, #7c3aed 50%, #2563eb 100%)",
          }}
        >
          {user?.username || "Member"}
        </span>
      </div>

      <PageHeader
        title="Dashboard"
        description="Track your active assignments, pending reviews, and earned performance points."
      />

      {/* Four Horizontally Aligned Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          variant="pink"
          label="Assigned Tasks"
          value={summary.assigned_tasks}
          hint="Excluding declined tasks"
          icon={<ListTodo className="h-4 w-4" />}
          badge={
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums text-white"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.2)",
                border: "1px solid rgba(255, 255, 255, 0.28)",
              }}
            >
              <TrendingUp className="h-3 w-3" />
              {completionRate}%
            </span>
          }
        />

        <StatCard
          variant="blue"
          label="In Progress"
          value={summary.in_progress}
          hint="Currently active"
          icon={<Clock className="h-4 w-4" />}
        />

        <StatCard
          variant="purple"
          label="Pending Review"
          value={summary.pending_review}
          hint="Awaiting admin decision"
          icon={<ClipboardCheck className="h-4 w-4" />}
        />

        <StatCard
          variant="green"
          label="Completed Tasks"
          value={summary.completed_tasks}
          hint={`${summary.total_points} points earned`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Improvements Attention Banner (shown only when revisions are requested) */}
      {data.improvements.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2
              className="text-sm font-semibold inline-flex items-center gap-2"
              style={{ color: "var(--status-amber-fg)" }}
            >
              <AlertTriangle className="h-4 w-4" />
              Tasks Requiring Improvements ({data.improvements.length})
            </h2>
            <Link
              to="/app/improvements"
              className="text-xs font-medium inline-flex items-center gap-1 hover:underline"
              style={{ color: "var(--status-purple-fg)" }}
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {data.improvements.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedId(a.id)}
                className="w-full text-left rounded-xl p-3.5 transition-colors hover:brightness-105"
                style={{
                  backgroundColor: "var(--status-amber-bg)",
                  border: "1px solid var(--status-amber-border)",
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                    {a.task_title}
                  </span>
                  <span
                    className="text-xs tabular-nums shrink-0"
                    style={{ color: "var(--status-amber-fg)" }}
                  >
                    {formatDeadlineRelative(a.deadline)}
                  </span>
                </div>
                {a.latest_feedback && (
                  <p className="text-xs mt-1 line-clamp-1" style={{ color: "var(--text-secondary)" }}>
                    Feedback: {a.latest_feedback}
                  </p>
                )}
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* First Row: Upcoming Deadlines (50%) & Recent Assignments (50%) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card
          className="p-5 sm:p-6 min-h-[190px] flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
              <span className="h-2 w-2 rounded-full bg-[#60a5fa] shadow-[0_0_8px_#60a5fa]" />
              Upcoming Deadlines
            </h2>
            <Link
              to="/app/tasks"
              className="btn-glow-secondary inline-flex items-center justify-center rounded-lg px-3 py-1 text-xs font-medium transition-all duration-200 hover:brightness-110"
              style={{
                backgroundColor: "var(--surface-secondary)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
              }}
            >
              My Tasks
            </Link>
          </div>
          {data.upcoming_deadlines.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-2.5">
              <Sparkles
                className="h-5 w-5"
                strokeWidth={1.6}
                style={{ color: "var(--status-purple-fg)" }}
              />
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                You have no upcoming deadlines right now.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {data.upcoming_deadlines.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  className="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 hover:bg-[var(--surface-secondary)] transition-colors"
                >
                  <div className="min-w-0">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {a.task_title}
                    </p>
                    <p className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                      {a.project_name} · {a.max_points} pts max
                    </p>
                  </div>
                  <span
                    className="text-xs font-medium tabular-nums shrink-0"
                    style={{
                      color: a.is_overdue ? "var(--status-amber-fg)" : "var(--text-secondary)",
                    }}
                  >
                    {formatDeadlineRelative(a.deadline)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6 min-h-[190px] flex flex-col">
          <h2 className="text-sm font-semibold mb-4 inline-flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
            <span className="h-2 w-2 rounded-full bg-[#a855f7] shadow-[0_0_8px_#a855f7]" />
            Recent Assignments
          </h2>
          {data.recent_assignments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-2.5">
              <Layers
                className="h-5 w-5"
                strokeWidth={1.6}
                style={{ color: "var(--status-purple-fg)" }}
              />
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                No tasks have been assigned to you yet.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {data.recent_assignments.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  className="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 hover:bg-[var(--surface-secondary)] transition-colors"
                >
                  <div className="min-w-0">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {a.task_title}
                    </p>
                    <p className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                      {a.project_name}
                    </p>
                  </div>
                  <StatusBadge status={a.status} overdue={a.is_overdue} />
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Second Row: Recent Activity (Full Width) */}
      <Card className="p-5 sm:p-6 min-h-[155px] flex flex-col">
        <h2 className="text-sm font-semibold mb-3 inline-flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
          <span className="h-2 w-2 rounded-full bg-[#ec4899] shadow-[0_0_8px_#ec4899]" />
          Recent Activity
        </h2>
        {data.recent_activity.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-5 gap-2.5">
            <Sparkles
              className="h-5 w-5"
              strokeWidth={1.6}
              style={{ color: "var(--status-purple-fg)" }}
            />
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Activity updates will appear here as tasks progress.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {data.recent_activity.map((act) => {
              const meta = STATUS_META[act.to_status as keyof typeof STATUS_META];
              return (
                <div
                  key={act.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                >
                  <span style={{ color: "var(--text-secondary)" }}>
                    <strong style={{ color: "var(--text-primary)" }}>{act.changed_by_name}</strong>{" "}
                    updated{" "}
                    <button
                      type="button"
                      onClick={() => setSelectedId(act.assignment_id)}
                      className="font-medium hover:underline"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {act.task_title}
                    </button>{" "}
                    →{" "}
                    <span
                      className="inline-flex items-center gap-1 font-medium"
                      style={{ color: meta?.fg || "var(--status-purple-fg)" }}
                    >
                      {meta && (
                        <span
                          className="h-1.5 w-1.5 rounded-full inline-block"
                          style={{ backgroundColor: meta.dot }}
                        />
                      )}
                      {meta?.label || act.to_status}
                    </span>
                  </span>
                  <span className="tabular-nums shrink-0" style={{ color: "var(--text-secondary)" }}>
                    {formatRelativeTime(act.created_at)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <AssignmentDetailModal
        assignmentId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={load}
      />
    </div>
  );
}
