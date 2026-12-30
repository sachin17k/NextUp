import type { AssignmentStatus } from "../types";

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatRelativeTime(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatDate(value);
}

export function formatDeadlineRelative(deadline: string): string {
  const diffMs = new Date(deadline).getTime() - Date.now();
  const diffDays = Math.ceil(diffMs / 86400000);
  if (diffMs < 0) {
    const overdueDays = Math.max(1, Math.ceil(Math.abs(diffMs) / 86400000));
    return `${overdueDays}d overdue`;
  }
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  return `In ${diffDays}d`;
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0m";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    const remHrs = hrs % 24;
    return remHrs ? `${days}d ${remHrs}h` : `${days}d`;
  }
  if (hrs > 0) return mins ? `${hrs}h ${mins}m` : `${hrs}h`;
  return `${Math.max(1, mins)}m`;
}

export interface StatusMetaItem {
  label: string;
  dot: string;
  bg: string;
  fg: string;
  border: string;
  colBg: string;
  colBorder: string;
  colGlow: string;
  cardBg: string;
  cardBorder: string;
}

export const STATUS_ORDER: AssignmentStatus[] = [
  "assigned",
  "in_progress",
  "under_review",
  "improvement_required",
  "decline_requested",
  "completed",
  "declined",
];

export const STATUS_META: Record<AssignmentStatus, StatusMetaItem> = {
  assigned: {
    label: "Assigned",
    dot: "var(--status-assigned-hex)",
    bg: "var(--status-assigned-bg)",
    fg: "var(--status-assigned-fg)",
    border: "var(--status-assigned-border)",
    colBg: "var(--status-assigned-col-bg)",
    colBorder: "var(--status-assigned-col-border)",
    colGlow: "var(--status-assigned-col-glow)",
    cardBg: "var(--status-assigned-card-bg)",
    cardBorder: "var(--status-assigned-card-border)",
  },
  in_progress: {
    label: "In Progress",
    dot: "var(--status-blue-hex)",
    bg: "var(--status-blue-bg)",
    fg: "var(--status-blue-fg)",
    border: "var(--status-blue-border)",
    colBg: "var(--status-blue-col-bg)",
    colBorder: "var(--status-blue-col-border)",
    colGlow: "var(--status-blue-col-glow)",
    cardBg: "var(--status-blue-card-bg)",
    cardBorder: "var(--status-blue-card-border)",
  },
  under_review: {
    label: "Under Review",
    dot: "var(--status-purple-hex)",
    bg: "var(--status-purple-bg)",
    fg: "var(--status-purple-fg)",
    border: "var(--status-purple-border)",
    colBg: "var(--status-purple-col-bg)",
    colBorder: "var(--status-purple-col-border)",
    colGlow: "var(--status-purple-col-glow)",
    cardBg: "var(--status-purple-card-bg)",
    cardBorder: "var(--status-purple-card-border)",
  },
  improvement_required: {
    label: "Improvement Required",
    dot: "var(--status-amber-hex)",
    bg: "var(--status-amber-bg)",
    fg: "var(--status-amber-fg)",
    border: "var(--status-amber-border)",
    colBg: "var(--status-amber-col-bg)",
    colBorder: "var(--status-amber-col-border)",
    colGlow: "var(--status-amber-col-glow)",
    cardBg: "var(--status-amber-card-bg)",
    cardBorder: "var(--status-amber-card-border)",
  },
  decline_requested: {
    label: "Decline Requested",
    dot: "var(--status-orange-hex)",
    bg: "var(--status-orange-bg)",
    fg: "var(--status-orange-fg)",
    border: "var(--status-orange-border)",
    colBg: "var(--status-orange-col-bg)",
    colBorder: "var(--status-orange-col-border)",
    colGlow: "var(--status-orange-col-glow)",
    cardBg: "var(--status-orange-card-bg)",
    cardBorder: "var(--status-orange-card-border)",
  },
  completed: {
    label: "Completed",
    dot: "var(--status-green-hex)",
    bg: "var(--status-green-bg)",
    fg: "var(--status-green-fg)",
    border: "var(--status-green-border)",
    colBg: "var(--status-green-col-bg)",
    colBorder: "var(--status-green-col-border)",
    colGlow: "var(--status-green-col-glow)",
    cardBg: "var(--status-green-card-bg)",
    cardBorder: "var(--status-green-card-border)",
  },
  declined: {
    label: "Declined",
    dot: "var(--status-red-hex)",
    bg: "var(--status-red-bg)",
    fg: "var(--status-red-fg)",
    border: "var(--status-red-border)",
    colBg: "var(--status-red-col-bg)",
    colBorder: "var(--status-red-col-border)",
    colGlow: "var(--status-red-col-glow)",
    cardBg: "var(--status-red-card-bg)",
    cardBorder: "var(--status-red-card-border)",
  },
};

export function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 7 * 86400000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function todayInput(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
