import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, UserCheck, XCircle } from "lucide-react";
import { api } from "../../api/client";
import type { User } from "../../types";
import { formatDateTime } from "../../utils/format";
import {
  Button,
  EmptyState,
  FieldLabel,
  Input,
  LoadingBlock,
  Modal,
  PageHeader,
} from "../../components/ui/primitives";
import { useToast } from "../../components/ui/Toast";
import { usePageMeta } from "../../utils/seo";

const REQUEST_VARIANTS = ["purple", "blue", "pink", "amber"] as const;

export function AdminRegistrations() {
  usePageMeta("Registration Requests — Admin — Task Portal");
  const toast = useToast();

  const [requests, setRequests] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<User | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.get<User[]>("/users/?role=user&approval_status=pending");
      setRequests(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (u: User) => {
    setBusyId(u.id);
    try {
      await api.post(`/users/${u.id}/approve/`);
      toast.success(`Approved ${u.username}. They can now sign in.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not approve user.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await api.post(`/users/${rejectTarget.id}/reject/`, { reason: rejectReason.trim() });
      toast.success(`Rejected ${rejectTarget.username}.`);
      setRejectTarget(null);
      setRejectReason("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reject user.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Registration Requests"
        description="Approve or reject new access requests before users can enter the portal."
      />

      {loading ? (
        <LoadingBlock rows={3} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="h-5 w-5" />}
          title="No pending requests"
          description="New user registrations will appear here for administrator approval."
        />
      ) : (
        <div className="space-y-3">
          {requests.map((u, idx) => {
            const variant = REQUEST_VARIANTS[idx % REQUEST_VARIANTS.length];
            return (
              <div
                key={u.id}
                className={`glass-kpi glass-kpi-${variant} rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <p className="text-[15px] font-semibold text-white">
                      {u.username}
                    </p>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.2)",
                        border: "1px solid rgba(255, 255, 255, 0.34)",
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: "#fbbf24",
                          boxShadow: "0 0 6px #fbbf24",
                        }}
                      />
                      Pending Approval
                    </span>
                  </div>
                  <p className="text-xs mt-1.5 text-white/85">
                    Domain: {u.domain_name || "Unassigned"} · Requested {formatDateTime(u.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <Button
                    variant="success"
                    size="sm"
                    loading={busyId === u.id}
                    onClick={() => handleApprove(u)}
                    className="!text-white !border-white/40 hover:!brightness-110"
                    style={{
                      background: "linear-gradient(135deg, #22c55e 0%, #059669 100%)",
                      color: "#FFFFFF",
                      border: "1px solid rgba(255, 255, 255, 0.42)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 6px 18px rgba(5, 150, 105, 0.45)",
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={busyId === u.id}
                    onClick={() => {
                      setRejectTarget(u);
                      setRejectReason("");
                    }}
                    className="!text-white !border-white/40 hover:!brightness-110"
                    style={{
                      background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
                      color: "#FFFFFF",
                      border: "1px solid rgba(255, 255, 255, 0.42)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 6px 18px rgba(220, 38, 38, 0.45)",
                    }}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.username || ""}?`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Rejected accounts cannot sign in to the portal. You may optionally share a reason.
          </p>
          <div>
            <FieldLabel htmlFor="reject-reason">Reason (optional)</FieldLabel>
            <Input
              id="reject-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Incorrect domain selected"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={rejectTarget !== null && busyId === rejectTarget.id}
              onClick={handleConfirmReject}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
