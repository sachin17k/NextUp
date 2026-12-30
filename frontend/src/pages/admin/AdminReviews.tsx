import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, ExternalLink, XCircle } from "lucide-react";
import { api } from "../../api/client";
import type { DeclineRequest, TaskAssignment } from "../../types";
import { formatDateTime } from "../../utils/format";
import {
  Button,
  EmptyState,
  LoadingBlock,
  PageHeader,
  Pill,
} from "../../components/ui/primitives";
import { AssignmentDetailModal } from "../shared/AssignmentDetailModal";
import { usePageMeta } from "../../utils/seo";

const REVIEW_VARIANTS = ["blue", "purple", "pink", "green"] as const;

export function AdminReviews() {
  usePageMeta("Reviews — Admin — Task Portal");
  const [reviews, setReviews] = useState<TaskAssignment[]>([]);
  const [declines, setDeclines] = useState<DeclineRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rev, dec] = await Promise.all([
        api.get<TaskAssignment[]>("/assignments/?status=under_review"),
        api.get<DeclineRequest[]>("/decline-requests/pending/"),
      ]);
      setReviews(rev);
      setDeclines(dec);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Reviews & Decline Requests"
        description="Approve submissions, request improvements, and decide on task decline requests."
      />

      {loading ? (
        <LoadingBlock rows={3} />
      ) : (
        <>
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                Pending Submissions
              </h2>
              <Pill tone={reviews.length > 0 ? "purple" : "neutral"}>
                <span className="tabular-nums">{reviews.length}</span>
              </Pill>
            </div>
            {reviews.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="h-5 w-5" />}
                title="All submissions reviewed"
                description="New work submitted by team members will appear here."
              />
            ) : (
              <div className="space-y-3">
                {reviews.map((a, idx) => {
                  const variant = REVIEW_VARIANTS[idx % REVIEW_VARIANTS.length];
                  return (
                    <div
                      key={a.id}
                      className={`glass-kpi glass-kpi-${variant} rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <p className="text-[15px] font-semibold text-white">
                            {a.task_title}
                          </p>
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                            style={{
                              backgroundColor: "rgba(255, 255, 255, 0.22)",
                              border: "1px solid rgba(255, 255, 255, 0.34)",
                            }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: "#FFFFFF",
                                boxShadow: "0 0 6px rgba(255, 255, 255, 0.9)",
                              }}
                            />
                            Under Review
                          </span>
                        </div>
                        <p className="text-xs mt-1.5 text-white/85">
                          {a.assignee_name} · {a.project_name} · Submitted{" "}
                          {formatDateTime(a.final_submitted_at)}
                        </p>
                        {a.latest_submission_url && (
                          <a
                            href={a.latest_submission_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs mt-2 text-white/95 hover:text-white hover:underline break-all"
                          >
                            {a.latest_submission_url}
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        )}
                      </div>
                      <Button size="sm" onClick={() => setSelectedId(a.id)} className="shrink-0">
                        Review
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                Pending Decline Requests
              </h2>
              <Pill tone={declines.length > 0 ? "amber" : "neutral"}>
                <span className="tabular-nums">{declines.length}</span>
              </Pill>
            </div>
            {declines.length === 0 ? (
              <EmptyState
                icon={<XCircle className="h-5 w-5" />}
                title="No decline requests"
                description="Requests from team members to decline an assigned task appear here."
              />
            ) : (
              <div className="space-y-3">
                {declines.map((d) => (
                  <div
                    key={d.id}
                    className="glass-kpi glass-kpi-amber rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <p className="text-[15px] font-semibold text-white">
                          {d.task_title}
                        </p>
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                          style={{
                            backgroundColor: "rgba(255, 255, 255, 0.22)",
                            border: "1px solid rgba(255, 255, 255, 0.34)",
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: "#FFFFFF",
                              boxShadow: "0 0 6px rgba(255, 255, 255, 0.9)",
                            }}
                          />
                          Decline Requested
                        </span>
                      </div>
                      <p className="text-xs mt-1.5 text-white/85">
                        Requested by {d.requested_by_name} · {d.project_name} ·{" "}
                        {formatDateTime(d.created_at)}
                      </p>
                      <p className="text-xs mt-2 text-white/95">
                        Reason: {d.reason || "No reason provided."}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => setSelectedId(d.assignment)}
                      className="shrink-0"
                    >
                      Decide
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <AssignmentDetailModal
        assignmentId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={load}
      />
    </div>
  );
}
