import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  MessageSquare,
  Play,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import { api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import type { TaskAssignment } from "../../types";
import {
  formatDateTime,
  formatDeadlineRelative,
  formatDuration,
  STATUS_META,
} from "../../utils/format";
import {
  Button,
  FieldLabel,
  Input,
  Modal,
  Pill,
  StatusBadge,
  Textarea,
} from "../../components/ui/primitives";
import { useToast } from "../../components/ui/Toast";

export function AssignmentDetailModal({
  assignmentId,
  onClose,
  onUpdated,
}: {
  assignmentId: number | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "admin";

  const [detail, setDetail] = useState<TaskAssignment | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Submission form
  const [outputUrl, setOutputUrl] = useState("");
  const [subComments, setSubComments] = useState("");

  // Admin review form
  const [reviewFeedback, setReviewFeedback] = useState("");
  const [showImprovementBox, setShowImprovementBox] = useState(false);

  // Decline request form
  const [showDeclineBox, setShowDeclineBox] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [declineAdminNote, setDeclineAdminNote] = useState("");

  // Comment form
  const [commentBody, setCommentBody] = useState("");

  const load = useCallback(async () => {
    if (!assignmentId) return;
    setLoading(true);
    try {
      const data = await api.get<TaskAssignment>(`/assignments/${assignmentId}/`);
      setDetail(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load task details.");
      onClose();
    } finally {
      setLoading(false);
    }
  }, [assignmentId, onClose, toast]);

  useEffect(() => {
    if (assignmentId) {
      setShowImprovementBox(false);
      setShowDeclineBox(false);
      setReviewFeedback("");
      setDeclineReason("");
      setDeclineAdminNote("");
      setOutputUrl("");
      setSubComments("");
      load();
    } else {
      setDetail(null);
    }
  }, [assignmentId, load]);

  const runAction = async (fn: () => Promise<TaskAssignment>, successMessage: string) => {
    setActionLoading(true);
    try {
      const updated = await fn();
      setDetail(updated);
      toast.success(successMessage);
      onUpdated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStart = () =>
    runAction(
      () => api.post<TaskAssignment>(`/assignments/${detail!.id}/start/`),
      "Task moved to In Progress."
    );

  const handleSubmitWork = (e: FormEvent) => {
    e.preventDefault();
    runAction(
      async () => {
        const res = await api.post<TaskAssignment>(`/assignments/${detail!.id}/submit/`, {
          output_url: outputUrl.trim(),
          comments: subComments.trim(),
        });
        setOutputUrl("");
        setSubComments("");
        return res;
      },
      "Work submitted for review."
    );
  };

  const handleApprove = () =>
    runAction(
      async () => {
        const res = await api.post<TaskAssignment>(`/assignments/${detail!.id}/approve/`, {
          feedback: reviewFeedback.trim(),
        });
        setReviewFeedback("");
        return res;
      },
      "Submission approved and points awarded."
    );

  const handleRequestImprovement = (e: FormEvent) => {
    e.preventDefault();
    if (reviewFeedback.trim().length < 5) {
      toast.error("Provide meaningful feedback (at least 5 characters).");
      return;
    }
    runAction(
      async () => {
        const res = await api.post<TaskAssignment>(
          `/assignments/${detail!.id}/request_improvement/`,
          { feedback: reviewFeedback.trim() }
        );
        setReviewFeedback("");
        setShowImprovementBox(false);
        return res;
      },
      "Improvement request sent to user."
    );
  };

  const handleRequestDecline = (e: FormEvent) => {
    e.preventDefault();
    runAction(
      async () => {
        const res = await api.post<TaskAssignment>(
          `/assignments/${detail!.id}/request_decline/`,
          { reason: declineReason.trim() }
        );
        setDeclineReason("");
        setShowDeclineBox(false);
        return res;
      },
      "Decline request sent for admin review."
    );
  };

  const handleDecideDecline = (decision: "approve" | "reject") =>
    runAction(
      async () => {
        const res = await api.post<TaskAssignment>(
          `/assignments/${detail!.id}/decide_decline/`,
          { decision, admin_note: declineAdminNote.trim() }
        );
        setDeclineAdminNote("");
        return res;
      },
      decision === "approve" ? "Decline request approved." : "Decline request rejected; task restored."
    );

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail || !commentBody.trim()) return;
    setActionLoading(true);
    try {
      await api.post(`/assignments/${detail.id}/comments/`, { body: commentBody.trim() });
      setCommentBody("");
      await load();
      toast.success("Comment posted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not post comment.");
    } finally {
      setActionLoading(false);
    }
  };

  const canUserStart =
    !isAdmin &&
    detail &&
    (detail.status === "assigned" || detail.status === "improvement_required");
  const canUserSubmit =
    !isAdmin &&
    detail &&
    (detail.status === "in_progress" || detail.status === "improvement_required");
  const canUserDecline =
    !isAdmin &&
    detail &&
    !["completed", "declined", "decline_requested"].includes(detail.status);

  return (
    <Modal
      open={assignmentId !== null}
      onClose={onClose}
      title={detail ? detail.task_title : "Task details"}
      description={detail ? `${detail.project_name} · ${detail.domain_name}` : "Loading..."}
      size="xl"
    >
      {loading && !detail ? (
        <div className="py-12 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
          Loading assignment details...
        </div>
      ) : detail ? (
        <div className="space-y-6">
          {/* Status + Key Metadata Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusBadge status={detail.status} overdue={detail.is_overdue} />
            <div className="flex items-center gap-2 flex-wrap">
              <Pill tone="neutral">Assignee: {detail.assignee_name}</Pill>
              <Pill tone="purple">
                <span className="tabular-nums">
                  {detail.status === "completed" && detail.points_awarded !== null
                    ? `${detail.points_awarded} / ${detail.max_points} pts`
                    : `${detail.max_points} pts max`}
                </span>
              </Pill>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text-primary)" }}>
            {detail.task_description || "No description provided."}
          </p>

          {/* Dates & Scoring Grid */}
          <div
            className="glass-subcard grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl p-4"
          >
            <div>
              <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                <Calendar className="h-3 w-3" /> Deadline
              </span>
              <p className="text-xs font-medium mt-1 tabular-nums" style={{ color: "var(--text-primary)" }}>
                {formatDateTime(detail.deadline)}
              </p>
              <p
                className="text-[11px] tabular-nums"
                style={{
                  color: detail.is_overdue ? "var(--status-amber-fg)" : "var(--text-secondary)",
                }}
              >
                {detail.status === "completed"
                  ? detail.late_days > 0
                    ? `${detail.late_days}d late`
                    : "On time"
                  : formatDeadlineRelative(detail.deadline)}
              </p>
            </div>
            <div>
              <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                Late Penalty
              </span>
              <p className="text-xs font-medium mt-1 tabular-nums" style={{ color: "var(--text-primary)" }}>
                -{detail.daily_penalty} pts / day
              </p>
            </div>
            <div>
              <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                <Clock className="h-3 w-3" /> Review Wait Excluded
              </span>
              <p className="text-xs font-medium mt-1 tabular-nums" style={{ color: "var(--text-primary)" }}>
                {formatDuration(detail.review_paused_seconds)}
              </p>
            </div>
            <div>
              <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                Earned Points
              </span>
              <p
                className="text-xs font-semibold mt-1 tabular-nums"
                style={{
                  color:
                    detail.status === "completed"
                      ? "var(--status-green-fg)"
                      : "var(--text-secondary)",
                }}
              >
                {detail.status === "completed" && detail.points_awarded !== null
                  ? `${detail.points_awarded} pts`
                  : "Pending approval"}
              </p>
            </div>
          </div>

          {/* Latest Improvement Feedback Banner */}
          {detail.status === "improvement_required" && detail.latest_feedback && (
            <div
              className="rounded-xl p-3.5 flex items-start gap-2.5"
              style={{
                backgroundColor: "var(--status-amber-bg)",
                border: "1px solid var(--status-amber-border)",
              }}
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--status-amber-fg)" }} />
              <div>
                <p className="text-xs font-semibold" style={{ color: "var(--status-amber-fg)" }}>
                  Admin feedback — improvement required
                </p>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-primary)" }}>
                  {detail.latest_feedback}
                </p>
              </div>
            </div>
          )}

          {/* Advisory AI/ML Prediction Notice */}
          {detail.prediction && (
            <div
              className="rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs"
              style={{
                backgroundColor: "var(--surface-secondary)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <Sparkles className="h-4 w-4 shrink-0" style={{ color: "var(--status-purple-fg)" }} />
              {detail.prediction.available ? (
                <span>
                  <strong style={{ color: "var(--text-primary)" }}>Advisory estimate:</strong>{" "}
                  ~{detail.prediction.estimated_completion_hours}h typical completion · Suggested priority:{" "}
                  <span className="capitalize font-medium" style={{ color: "var(--text-primary)" }}>
                    {detail.prediction.suggested_priority}
                  </span>{" "}
                  ({detail.prediction.sample_size} historical tasks).
                </span>
              ) : (
                <span>{detail.prediction.message}</span>
              )}
            </div>
          )}

          {/* Admin Decline Request Review Panel */}
          {isAdmin && detail.status === "decline_requested" && (
            <div
              className="rounded-xl p-4 space-y-3"
              style={{
                backgroundColor: "var(--status-orange-bg)",
                border: "1px solid var(--status-orange-border)",
              }}
            >
              <p className="text-sm font-semibold" style={{ color: "var(--status-orange-fg)" }}>
                Pending decline request
              </p>
              <p className="text-xs" style={{ color: "var(--text-primary)" }}>
                Reason:{" "}
                {detail.decline_requests?.find((r) => r.status === "pending")?.reason ||
                  "No reason provided."}
              </p>
              <div>
                <FieldLabel htmlFor="decline-admin-note">Decision note (optional)</FieldLabel>
                <Input
                  id="decline-admin-note"
                  value={declineAdminNote}
                  onChange={(e) => setDeclineAdminNote(e.target.value)}
                  placeholder="Explain your decision to the user"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="danger"
                  size="sm"
                  loading={actionLoading}
                  onClick={() => handleDecideDecline("approve")}
                >
                  Approve Decline
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={actionLoading}
                  onClick={() => handleDecideDecline("reject")}
                >
                  Reject Decline (Restore Task)
                </Button>
              </div>
            </div>
          )}

          {/* Admin Submission Review Panel */}
          {isAdmin && detail.status === "under_review" && (
            <div
              className="rounded-xl p-4 space-y-3"
              style={{
                backgroundColor: "var(--status-purple-bg)",
                border: "1px solid var(--status-purple-border)",
              }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                  Review submission
                </p>
                {detail.submissions?.[0] && (
                  <a
                    href={detail.submissions[0].output_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                    style={{ color: "var(--status-purple-fg)" }}
                  >
                    Open latest output <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div>
                <FieldLabel htmlFor="admin-review-feedback">
                  Feedback {showImprovementBox ? "(required for improvement request)" : "(optional for approval)"}
                </FieldLabel>
                <Textarea
                  id="admin-review-feedback"
                  rows={3}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="Write clear review feedback..."
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="success"
                  size="sm"
                  loading={actionLoading}
                  onClick={handleApprove}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve &amp; Award Points
                </Button>
                {!showImprovementBox ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowImprovementBox(true)}
                  >
                    Request Improvement
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    size="sm"
                    loading={actionLoading}
                    onClick={handleRequestImprovement}
                  >
                    Send Improvement Request
                  </Button>
                )}
              </div>
              <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                Points are calculated automatically on the backend against the user&apos;s final accepted submission time, excluding admin review wait time.
              </p>
            </div>
          )}

          {/* User Action Controls */}
          {!isAdmin && (canUserStart || canUserSubmit || canUserDecline) && (
            <div
              className="rounded-xl p-4 space-y-4"
              style={{
                backgroundColor: "var(--surface-secondary)",
                border: "1px solid var(--border)",
              }}
            >
              <div className="flex items-center gap-2 flex-wrap">
                {canUserStart && (
                  <Button variant="primary" size="sm" loading={actionLoading} onClick={handleStart}>
                    <Play className="h-3.5 w-3.5" />
                    Start Task
                  </Button>
                )}
                {canUserDecline && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowDeclineBox((v) => !v)}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Request to Decline
                  </Button>
                )}
              </div>

              {canUserSubmit && (
                <form
                  onSubmit={handleSubmitWork}
                  className="space-y-3 pt-3"
                  style={{ borderTop: "1px solid var(--border)" }}
                >
                  <p className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                    {detail.status === "improvement_required"
                      ? "Resubmit updated work"
                      : "Submit completed work"}
                  </p>
                  <div>
                    <FieldLabel htmlFor="sub-url" required>
                      Output URL
                    </FieldLabel>
                    <Input
                      id="sub-url"
                      type="url"
                      required
                      value={outputUrl}
                      onChange={(e) => setOutputUrl(e.target.value)}
                      placeholder="https://github.com/..."
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="sub-comments">Submission notes (optional)</FieldLabel>
                    <Textarea
                      id="sub-comments"
                      rows={2}
                      value={subComments}
                      onChange={(e) => setSubComments(e.target.value)}
                      placeholder="Summarize what you completed or updated..."
                    />
                  </div>
                  <Button type="submit" size="sm" loading={actionLoading}>
                    <Send className="h-3.5 w-3.5" />
                    {detail.status === "improvement_required"
                      ? "Submit Revision"
                      : "Submit for Review"}
                  </Button>
                </form>
              )}

              {showDeclineBox && (
                <form
                  onSubmit={handleRequestDecline}
                  className="space-y-2.5 pt-3"
                  style={{ borderTop: "1px solid var(--border)" }}
                >
                  <FieldLabel htmlFor="decline-reason">Reason (optional)</FieldLabel>
                  <Textarea
                    id="decline-reason"
                    rows={2}
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="Explain why you are requesting to decline this task..."
                  />
                  <div className="flex items-center gap-2">
                    <Button type="submit" variant="danger" size="sm" loading={actionLoading}>
                      Submit Decline Request
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setShowDeclineBox(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Submission History */}
          <div>
            <h3
              className="text-xs font-semibold flex items-center gap-1.5 mb-2.5"
              style={{ color: "var(--text-primary)" }}
            >
              <History className="h-3.5 w-3.5" />
              Submission History ({detail.submissions?.length || 0})
            </h3>
            {detail.submissions && detail.submissions.length > 0 ? (
              <div className="space-y-2.5">
                {detail.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl p-3.5 text-xs space-y-1.5"
                    style={{
                      backgroundColor: "var(--surface-secondary)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                        Version {sub.version}
                      </span>
                      <div className="flex items-center gap-2">
                        <Pill
                          tone={
                            sub.review_status === "approved"
                              ? "green"
                              : sub.review_status === "improvement_required"
                              ? "amber"
                              : "purple"
                          }
                        >
                          {sub.review_status === "approved"
                            ? "Approved"
                            : sub.review_status === "improvement_required"
                            ? "Improvement Required"
                            : "Pending Review"}
                        </Pill>
                        <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
                          {formatDateTime(sub.submitted_at)}
                        </span>
                      </div>
                    </div>
                    <a
                      href={sub.output_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 break-all hover:underline"
                      style={{ color: "var(--status-purple-fg)" }}
                    >
                      {sub.output_url}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    {sub.comments && (
                      <p style={{ color: "var(--text-secondary)" }}>{sub.comments}</p>
                    )}
                    {sub.admin_feedback && (
                      <div
                        className="mt-2 pt-2"
                        style={{ borderTop: "1px solid var(--border)" }}
                      >
                        <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                          Review feedback ({sub.reviewed_by_name || "Admin"}):{" "}
                        </span>
                        <span style={{ color: "var(--text-secondary)" }}>{sub.admin_feedback}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                No submissions yet.
              </p>
            )}
          </div>

          {/* Comments Section */}
          <div>
            <h3
              className="text-xs font-semibold flex items-center gap-1.5 mb-2.5"
              style={{ color: "var(--text-primary)" }}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Comments ({detail.comments?.length || 0})
            </h3>
            <div className="space-y-2 mb-3 max-h-56 overflow-y-auto">
              {detail.comments && detail.comments.length > 0 ? (
                detail.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl px-3.5 py-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--surface-secondary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                        {c.author_name}{" "}
                        <span
                          className="font-normal text-[11px]"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          ({c.author_role === "admin" ? "Admin" : "Member"})
                        </span>
                      </span>
                      <span className="tabular-nums text-[11px]" style={{ color: "var(--text-secondary)" }}>
                        {formatDateTime(c.created_at)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap" style={{ color: "var(--text-primary)" }}>
                      {c.body}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  No comments yet. Use this thread for clarifications or review notes.
                </p>
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <Input
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a comment..."
                aria-label="Add a comment"
              />
              <Button type="submit" size="md" loading={actionLoading} disabled={!commentBody.trim()}>
                Post
              </Button>
            </form>
          </div>

          {/* Activity History */}
          {detail.transitions && detail.transitions.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                Activity Log
              </h3>
              <div className="space-y-1.5">
                {detail.transitions.slice(0, 8).map((t) => {
                  const meta = STATUS_META[t.to_status as keyof typeof STATUS_META];
                  return (
                    <div
                      key={t.id}
                      className="flex items-start justify-between gap-3 text-[11.5px] py-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <span>
                        <strong style={{ color: "var(--text-primary)" }}>{t.changed_by_name}</strong>{" "}
                        →{" "}
                        <span
                          className="inline-flex items-center gap-1 font-medium"
                          style={{ color: meta?.fg || "var(--text-primary)" }}
                        >
                          {meta && (
                            <span
                              className="h-1.5 w-1.5 rounded-full inline-block"
                              style={{ backgroundColor: meta.dot }}
                            />
                          )}
                          {meta?.label || t.to_status}
                        </span>
                        {t.note ? ` — ${t.note}` : ""}
                      </span>
                      <span className="shrink-0 tabular-nums">{formatDateTime(t.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
