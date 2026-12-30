import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Plus,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import type { AdminDashboardData } from "../../types";
import { formatDeadlineRelative, formatRelativeTime } from "../../utils/format";
import {
  Button,
  Card,
  LoadingBlock,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../../components/ui/primitives";
import { AssignmentDetailModal } from "../shared/AssignmentDetailModal";
import { usePageMeta } from "../../utils/seo";

export function AdminDashboard() {
  usePageMeta("Admin Dashboard — Next up");
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [queueTab, setQueueTab] = useState<"reviews" | "registrations">("reviews");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<AdminDashboardData>("/dashboard/admin/");
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !data) {
    return (
      <div>
        <PageHeader
          title="Dashboard"
          description="Team workload, pending approvals, reviews, and upcoming deadlines."
        />
        <LoadingBlock rows={4} />
      </div>
    );
  }

  const { summary } = data;
  const completionRate =
    summary.total_tasks > 0
      ? Math.round((summary.completed_tasks / summary.total_tasks) * 100)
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
          style={{ color: isDark ? "#c084fc" : "#7c3aed" }}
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
          {user?.username || "Admin"}
        </span>
      </div>

      <PageHeader
        title="Dashboard"
        description="Team workload, pending approvals, reviews, and upcoming deadlines."
        actions={
          <Link to="/admin/tasks">
            <Button size="sm">
              <Plus className="h-3.5 w-3.5" />
              Manage Tasks
            </Button>
          </Link>
        }
      />

      {/* Four Primary Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          variant="pink"
          label="Total Users"
          value={summary.total_users}
          hint={
            summary.pending_registrations > 0
              ? `${summary.pending_registrations} pending approval`
              : "All requests reviewed"
          }
          icon={<Users className="h-4 w-4" />}
          badge={
            summary.pending_registrations > 0 ? (
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums text-white"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.2)",
                  border: "1px solid rgba(255, 255, 255, 0.28)",
                }}
              >
                +{summary.pending_registrations} new
              </span>
            ) : undefined
          }
        />
        <StatCard
          variant="blue"
          label="Active Projects"
          value={summary.active_projects}
          hint="Open company initiatives"
          icon={<FolderKanban className="h-4 w-4" />}
        />
        <StatCard
          variant="purple"
          label="Total Tasks"
          value={summary.total_tasks}
          hint={
            summary.pending_reviews > 0
              ? `${summary.pending_reviews} awaiting review`
              : "No pending reviews"
          }
          icon={<ClipboardCheck className="h-4 w-4" />}
        />
        <StatCard
          variant="green"
          label="Completed Tasks"
          value={summary.completed_tasks}
          hint={`${completionRate}% assignment completion`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* First Row: Unified Action Queue (50%) + Upcoming Deadlines (50%) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 sm:p-6 min-h-[240px] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div
              className="inline-flex items-center gap-1 rounded-full p-1"
              style={{
                backgroundColor: "var(--surface-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                onClick={() => setQueueTab("reviews")}
                className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                  queueTab === "reviews" ? "btn-glow-primary text-white" : ""
                }`}
                style={{
                  color: queueTab === "reviews" ? "#FFFFFF" : "var(--text-secondary)",
                }}
              >
                Reviews ({summary.pending_reviews})
              </button>
              <button
                type="button"
                onClick={() => setQueueTab("registrations")}
                className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                  queueTab === "registrations" ? "btn-glow-primary text-white" : ""
                }`}
                style={{
                  color: queueTab === "registrations" ? "#FFFFFF" : "var(--text-secondary)",
                }}
              >
                Registrations ({summary.pending_registrations})
              </button>
            </div>

            <Link
              to={queueTab === "reviews" ? "/admin/reviews" : "/admin/registrations"}
              className="btn-glow-secondary inline-flex items-center justify-center rounded-lg px-3 py-1 text-xs font-medium transition-all duration-200 hover:brightness-110"
              style={{
                backgroundColor: "var(--surface-secondary)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
              }}
            >
              View all
            </Link>
          </div>

          {queueTab === "reviews" ? (
            data.pending_review_list.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-2.5">
                <ClipboardCheck
                  className="h-5 w-5"
                  strokeWidth={1.6}
                  style={{ color: "var(--status-purple-fg)" }}
                />
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  No submissions awaiting review.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {data.pending_review_list.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAssignmentId(a.id)}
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
                        {a.assignee_name} · {a.project_name}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </button>
                ))}
              </div>
            )
          ) : data.pending_registration_list.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-2.5">
              <UserCheck
                className="h-5 w-5"
                strokeWidth={1.6}
                style={{ color: "var(--status-purple-fg)" }}
              />
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                No pending registration requests.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {data.pending_registration_list.map((u) => (
                <div
                  key={u.id}
                  className="px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 hover:bg-[var(--surface-secondary)] transition-colors"
                >
                  <div className="min-w-0">
                    <p
                      className="text-sm font-medium truncate"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {u.username}
                    </p>
                    <p className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                      {u.domain_name || "No domain"} · {formatRelativeTime(u.created_at)}
                    </p>
                  </div>
                  <Link to="/admin/registrations" className="shrink-0">
                    <Button variant="secondary" size="sm">
                      Review
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6 min-h-[240px] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2" style={{ color: "var(--text-primary)" }}>
              <span className="h-2 w-2 rounded-full bg-[#60a5fa] shadow-[0_0_8px_#60a5fa]" />
              Upcoming Deadlines
            </h2>
            <Link
              to="/admin/tasks"
              className="btn-glow-secondary inline-flex items-center justify-center rounded-lg px-3 py-1 text-xs font-medium transition-all duration-200 hover:brightness-110"
              style={{
                backgroundColor: "var(--surface-secondary)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
              }}
            >
              All Tasks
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
                No upcoming deadlines.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {data.upcoming_deadlines.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedAssignmentId(a.id)}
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
                      {a.assignee_name} · {a.project_name}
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
      </div>

      <AssignmentDetailModal
        assignmentId={selectedAssignmentId}
        onClose={() => setSelectedAssignmentId(null)}
        onUpdated={load}
      />
    </div>
  );
}
