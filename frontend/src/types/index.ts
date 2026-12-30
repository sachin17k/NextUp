export type UserRole = "admin" | "user";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export type AssignmentStatus =
  | "assigned"
  | "in_progress"
  | "under_review"
  | "improvement_required"
  | "completed"
  | "decline_requested"
  | "declined";

export interface Domain {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  user_count?: number;
  project_count?: number;
  task_count?: number;
  is_referenced?: boolean;
  created_at?: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  approval_status: ApprovalStatus;
  domain: number | null;
  domain_name: string | null;
  is_active: boolean;
  approved_at: string | null;
  rejection_reason: string;
  created_at: string;
  assigned_count: number;
  completed_count: number;
  total_points: number;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  domain: number;
  domain_name: string;
  start_date: string;
  target_date: string;
  status: "active" | "completed" | "archived";
  created_by: number | null;
  created_by_name: string | null;
  task_count: number;
  assignment_count: number;
  completed_assignment_count: number;
  progress_percent: number;
  created_at: string;
}

export interface Submission {
  id: number;
  assignment: number;
  version: number;
  output_url: string;
  comments: string;
  submitted_by_name: string | null;
  submitted_at: string;
  review_status: "pending" | "approved" | "improvement_required";
  admin_feedback: string;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
}

export interface TaskComment {
  id: number;
  assignment: number;
  author: number | null;
  author_name: string;
  author_role: UserRole;
  body: string;
  created_at: string;
}

export interface DeclineRequest {
  id: number;
  assignment: number;
  task_title: string;
  project_name: string;
  requested_by_name: string | null;
  reason: string;
  previous_status: AssignmentStatus;
  status: "pending" | "approved" | "rejected";
  admin_note: string;
  decided_by_name: string | null;
  decided_at: string | null;
  created_at: string;
}

export interface StatusTransition {
  id: number;
  from_status: string;
  to_status: string;
  changed_by_name: string;
  note: string;
  created_at: string;
}

export interface PredictionInfo {
  available: boolean;
  sample_size: number;
  required_sample_size: number;
  message: string;
  estimated_completion_hours: number | null;
  suggested_priority: string | null;
  late_rate_percent?: number;
  advisory_only: boolean;
}

export interface TaskAssignment {
  id: number;
  task_id: number;
  task_title: string;
  task_description: string;
  project_id: number;
  project_name: string;
  domain_id: number;
  domain_name: string;
  start_date: string;
  deadline: string;
  max_points: number;
  daily_penalty: number;
  assignee: number;
  assignee_name: string;
  assignee_domain: string | null;
  status: AssignmentStatus;
  previous_status: string;
  started_at: string | null;
  first_submitted_at: string | null;
  final_submitted_at: string | null;
  completed_at: string | null;
  declined_at: string | null;
  review_paused_seconds: number;
  points_awarded: number | null;
  late_days: number;
  is_scored: boolean;
  is_overdue: boolean;
  submission_count: number;
  comment_count: number;
  latest_submission_url: string | null;
  latest_feedback: string;
  created_at: string;
  updated_at: string;
  // Detail-only fields
  submissions?: Submission[];
  comments?: TaskComment[];
  decline_requests?: DeclineRequest[];
  transitions?: StatusTransition[];
  prediction?: PredictionInfo;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  project: number;
  project_name: string;
  domain: number;
  domain_name: string;
  start_date: string;
  deadline: string;
  max_points: number;
  daily_penalty: number;
  created_by_name: string | null;
  assignments: TaskAssignment[];
  assignment_count: number;
  completed_count: number;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  kind: string;
  title: string;
  message: string;
  assignment: number | null;
  is_read: boolean;
  created_at: string;
}

export interface ActivityItem {
  id: number;
  assignment_id: number;
  task_title: string;
  from_status: string;
  to_status: string;
  changed_by_name: string;
  note: string;
  created_at: string;
}

export interface AdminDashboardData {
  summary: {
    total_users: number;
    active_projects: number;
    total_tasks: number;
    completed_tasks: number;
    pending_registrations: number;
    pending_reviews: number;
    pending_declines: number;
  };
  recent_assignments: TaskAssignment[];
  upcoming_deadlines: TaskAssignment[];
  pending_registration_list: User[];
  pending_review_list: TaskAssignment[];
  recent_activity: ActivityItem[];
}

export interface UserDashboardData {
  summary: {
    assigned_tasks: number;
    in_progress: number;
    pending_review: number;
    completed_tasks: number;
    total_points: number;
    improvements_count: number;
  };
  upcoming_deadlines: TaskAssignment[];
  recent_assignments: TaskAssignment[];
  improvements: TaskAssignment[];
  recent_activity: ActivityItem[];
}

export interface LeaderboardRow {
  rank: number;
  id: number;
  username: string;
  domain_id: number | null;
  domain_name: string;
  completed_tasks: number;
  total_points: number;
}
