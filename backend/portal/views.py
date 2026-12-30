from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
from django.db.models import Count, Max, Q, Sum
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    Comment,
    DeclineRequest,
    Domain,
    Notification,
    Project,
    StatusTransition,
    Submission,
    Task,
    TaskAssignment,
    User,
)
from .permissions import IsAdminRole, IsApprovedUser
from .prediction import get_advisory_prediction
from .scoring import accumulate_review_pause, calculate_final_points
from .serializers import (
    CommentSerializer,
    DeclineRequestSerializer,
    DomainSerializer,
    NotificationSerializer,
    ProjectSerializer,
    PublicDomainSerializer,
    RegisterSerializer,
    SubmissionCreateSerializer,
    TaskAssignmentDetailSerializer,
    TaskAssignmentListSerializer,
    TaskSerializer,
    UserDetailSerializer,
)


def _record_transition(assignment, from_status, to_status, user, note=""):
    StatusTransition.objects.create(
        assignment=assignment,
        from_status=from_status or "",
        to_status=to_status,
        changed_by=user,
        note=note,
    )


def _notify(recipient, kind, title, message, assignment=None):
    if recipient and recipient.is_active:
        Notification.objects.create(
            recipient=recipient,
            kind=kind,
            title=title,
            message=message,
            assignment=assignment,
        )


def _notify_admins(kind, title, message, assignment=None):
    admins = User.objects.filter(
        Q(role=User.Role.ADMIN) | Q(is_superuser=True),
        is_active=True,
    )
    for admin in admins:
        _notify(admin, kind, title, message, assignment=assignment)


# ---------------------------------------------------------------------------
# Public & Authentication Endpoints
# ---------------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    return Response({"status": "ok", "timestamp": timezone.now().isoformat()})


@api_view(["GET"])
@permission_classes([AllowAny])
def public_domains(request):
    domains = Domain.objects.filter(is_active=True).order_by("name")
    return Response(PublicDomainSerializer(domains, many=True).data)


@api_view(["POST"])
@permission_classes([AllowAny])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()

    _notify_admins(
        Notification.Kind.REGISTRATION_REQUEST,
        "New registration request",
        f"{user.username} requested access for domain {user.domain.name if user.domain else 'Unassigned'}.",
    )

    return Response(
        {
            "detail": "Registration submitted. Your account is pending administrator approval.",
            "username": user.username,
            "approval_status": user.approval_status,
            "domain_name": user.domain.name if user.domain else None,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    username = (request.data.get("username") or "").strip()
    password = request.data.get("password") or ""

    if not username or not password:
        return Response(
            {"detail": "Username and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Support case-insensitive username lookup for clean UX
    matched_user = User.objects.filter(username__iexact=username).first()
    auth_username = matched_user.username if matched_user else username
    user = authenticate(request, username=auth_username, password=password)

    if user is None:
        return Response(
            {"detail": "Invalid username or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    if not user.is_active:
        return Response(
            {"detail": "This account has been deactivated. Contact an administrator.", "code": "account_inactive"},
            status=status.HTTP_403_FORBIDDEN,
        )

    if not user.is_admin_role:
        if user.approval_status == User.ApprovalStatus.PENDING:
            return Response(
                {
                    "detail": "Your account is pending administrator approval.",
                    "code": "pending_approval",
                    "approval_status": user.approval_status,
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        if user.approval_status == User.ApprovalStatus.REJECTED:
            return Response(
                {
                    "detail": user.rejection_reason
                    or "Your registration request was rejected. Contact an administrator.",
                    "code": "registration_rejected",
                    "approval_status": user.approval_status,
                },
                status=status.HTTP_403_FORBIDDEN,
            )

    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserDetailSerializer(user).data,
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    refresh_token = request.data.get("refresh")
    if refresh_token:
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            pass
    return Response({"detail": "Signed out successfully."})


@api_view(["GET"])
@permission_classes([IsApprovedUser])
def me_view(request):
    return Response(UserDetailSerializer(request.user).data)


# ---------------------------------------------------------------------------
# Domains
# ---------------------------------------------------------------------------

class DomainViewSet(viewsets.ModelViewSet):
    serializer_class = DomainSerializer
    queryset = Domain.objects.all().order_by("name")

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsApprovedUser()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = Domain.objects.all().order_by("name")
        active_only = self.request.query_params.get("active")
        if active_only == "true" or not self.request.user.is_admin_role:
            qs = qs.filter(is_active=True)
        return qs

    def destroy(self, request, *args, **kwargs):
        domain = self.get_object()
        if domain.is_referenced:
            return Response(
                {
                    "detail": (
                        "This domain is referenced by users, projects, or tasks and cannot be "
                        "permanently deleted. Deactivate it instead."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    def toggle_active(self, request, pk=None):
        domain = self.get_object()
        domain.is_active = not domain.is_active
        domain.save(update_fields=["is_active", "updated_at"])
        return Response(DomainSerializer(domain).data)

    @action(detail=True, methods=["get"], permission_classes=[IsAdminRole])
    def users(self, request, pk=None):
        domain = self.get_object()
        users = domain.users.all().order_by("username")
        return Response(UserDetailSerializer(users, many=True).data)


# ---------------------------------------------------------------------------
# Users & Registration Requests (Admin)
# ---------------------------------------------------------------------------

class UserViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = UserDetailSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        qs = User.objects.select_related("domain").annotate(
            assigned_count_agg=Count(
                "assignments",
                filter=~Q(assignments__status=TaskAssignment.Status.DECLINED),
                distinct=True,
            ),
            completed_count_agg=Count(
                "assignments",
                filter=Q(assignments__status=TaskAssignment.Status.COMPLETED),
                distinct=True,
            ),
            total_points_agg=Sum(
                "assignments__points_awarded",
                filter=Q(
                    assignments__status=TaskAssignment.Status.COMPLETED,
                    assignments__is_scored=True,
                ),
            ),
        )
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(username__icontains=search)

        domain_id = self.request.query_params.get("domain")
        if domain_id:
            qs = qs.filter(domain_id=domain_id)

        approval = self.request.query_params.get("approval_status")
        if approval:
            qs = qs.filter(approval_status=approval)

        role = self.request.query_params.get("role")
        if role:
            qs = qs.filter(role=role)

        return qs.order_by("-created_at")

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        user = self.get_object()
        if user.is_admin_role:
            return Response({"detail": "Admin accounts do not require approval."}, status=400)
        user.approval_status = User.ApprovalStatus.APPROVED
        user.approved_at = timezone.now()
        user.approved_by = request.user
        user.rejection_reason = ""
        user.is_active = True
        user.save(
            update_fields=[
                "approval_status",
                "approved_at",
                "approved_by",
                "rejection_reason",
                "is_active",
            ]
        )
        return Response(UserDetailSerializer(user).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        user = self.get_object()
        if user.is_admin_role:
            return Response({"detail": "Cannot reject an admin account."}, status=400)
        reason = (request.data.get("reason") or "").strip()
        user.approval_status = User.ApprovalStatus.REJECTED
        user.rejection_reason = reason
        user.save(update_fields=["approval_status", "rejection_reason"])
        return Response(UserDetailSerializer(user).data)

    @action(detail=True, methods=["post"])
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        if user.id == request.user.id:
            return Response({"detail": "You cannot deactivate your own account."}, status=400)
        user.is_active = not user.is_active
        user.save(update_fields=["is_active"])
        return Response(UserDetailSerializer(user).data)

    @action(detail=True, methods=["patch"])
    def update_domain(self, request, pk=None):
        user = self.get_object()
        domain_id = request.data.get("domain_id")
        if domain_id is None:
            return Response({"detail": "domain_id is required."}, status=400)
        try:
            domain = Domain.objects.get(pk=domain_id)
        except Domain.DoesNotExist:
            return Response({"detail": "Domain not found."}, status=404)
        user.domain = domain
        user.save(update_fields=["domain"])
        return Response(UserDetailSerializer(user).data)

    @action(detail=True, methods=["get"])
    def assignments(self, request, pk=None):
        user = self.get_object()
        qs = (
            TaskAssignment.objects.filter(assignee=user)
            .select_related("task", "task__project", "task__domain", "assignee", "assignee__domain")
            .prefetch_related("submissions", "comments")
        )
        return Response(TaskAssignmentListSerializer(qs, many=True).data)


# ---------------------------------------------------------------------------
# Projects
# ---------------------------------------------------------------------------

class ProjectViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [IsApprovedUser()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = Project.objects.select_related("domain", "created_by")
        user = self.request.user
        if not user.is_admin_role:
            qs = qs.filter(tasks__assignments__assignee=user).distinct()

        domain_id = self.request.query_params.get("domain")
        if domain_id:
            qs = qs.filter(domain_id=domain_id)

        project_status = self.request.query_params.get("status")
        if project_status:
            qs = qs.filter(status=project_status)

        return qs.order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    def archive(self, request, pk=None):
        project = self.get_object()
        project.status = Project.Status.ARCHIVED
        project.save(update_fields=["status", "updated_at"])
        return Response(ProjectSerializer(project, context={"request": request}).data)

    @action(detail=True, methods=["get"], permission_classes=[IsApprovedUser])
    def tasks(self, request, pk=None):
        project = self.get_object()
        if request.user.is_admin_role:
            tasks = (
                project.tasks.select_related("project", "domain", "created_by")
                .prefetch_related("assignments", "assignments__assignee", "assignments__submissions", "assignments__comments")
                .order_by("deadline")
            )
            return Response(TaskSerializer(tasks, many=True).data)
        assignments = (
            TaskAssignment.objects.filter(task__project=project, assignee=request.user)
            .select_related("task", "task__project", "task__domain", "assignee", "assignee__domain")
            .prefetch_related("submissions", "comments")
            .order_by("task__deadline")
        )
        return Response(TaskAssignmentListSerializer(assignments, many=True).data)


# ---------------------------------------------------------------------------
# Tasks (Admin Management + Multi-user independent assignments)
# ---------------------------------------------------------------------------

class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        qs = (
            Task.objects.select_related("project", "domain", "created_by")
            .prefetch_related(
                "assignments",
                "assignments__assignee",
                "assignments__assignee__domain",
                "assignments__submissions",
                "assignments__comments",
            )
        )
        project_id = self.request.query_params.get("project")
        if project_id:
            qs = qs.filter(project_id=project_id)
        domain_id = self.request.query_params.get("domain")
        if domain_id:
            qs = qs.filter(domain_id=domain_id)
        return qs.order_by("deadline", "-created_at")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        assignee_ids = serializer.validated_data.pop("assignee_ids", [])

        task = serializer.save(created_by=request.user)

        if assignee_ids:
            users = User.objects.filter(
                id__in=assignee_ids,
                role=User.Role.USER,
                approval_status=User.ApprovalStatus.APPROVED,
                is_active=True,
            )
            for assignee in users:
                assignment = TaskAssignment.objects.create(
                    task=task,
                    assignee=assignee,
                    status=TaskAssignment.Status.ASSIGNED,
                )
                _record_transition(
                    assignment,
                    "",
                    TaskAssignment.Status.ASSIGNED,
                    request.user,
                    note="Task assigned by administrator.",
                )
                _notify(
                    assignee,
                    Notification.Kind.TASK_ASSIGNED,
                    f"New task: {task.title}",
                    f"You were assigned '{task.title}' in {task.project.name} (max {task.max_points} pts).",
                    assignment=assignment,
                )

        refreshed = self.get_queryset().get(pk=task.pk)
        return Response(self.get_serializer(refreshed).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def assign(self, request, pk=None):
        task = self.get_object()
        assignee_ids = request.data.get("assignee_ids", [])
        if not isinstance(assignee_ids, list) or not assignee_ids:
            return Response({"detail": "Provide at least one assignee_id."}, status=400)

        users = User.objects.filter(
            id__in=assignee_ids,
            role=User.Role.USER,
            approval_status=User.ApprovalStatus.APPROVED,
            is_active=True,
        )
        created = []
        for assignee in users:
            try:
                assignment = TaskAssignment.objects.create(
                    task=task,
                    assignee=assignee,
                    status=TaskAssignment.Status.ASSIGNED,
                )
                _record_transition(
                    assignment,
                    "",
                    TaskAssignment.Status.ASSIGNED,
                    request.user,
                    note="Task assigned by administrator.",
                )
                _notify(
                    assignee,
                    Notification.Kind.TASK_ASSIGNED,
                    f"New task: {task.title}",
                    f"You were assigned '{task.title}' in {task.project.name}.",
                    assignment=assignment,
                )
                created.append(assignment.id)
            except IntegrityError:
                continue

        return Response(
            {
                "created_assignment_ids": created,
                "task": self.get_serializer(self.get_queryset().get(pk=task.pk)).data,
            }
        )


# ---------------------------------------------------------------------------
# Task Assignments (Complete Lifecycle, Submissions, Reviews, Declines, Comments)
# ---------------------------------------------------------------------------

class TaskAssignmentViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsApprovedUser]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return TaskAssignmentDetailSerializer
        return TaskAssignmentListSerializer

    def get_queryset(self):
        user = self.request.user
        qs = TaskAssignment.objects.select_related(
            "task",
            "task__project",
            "task__domain",
            "assignee",
            "assignee__domain",
        ).prefetch_related(
            "submissions",
            "comments",
            "comments__author",
            "decline_requests",
            "transitions",
        )
        if not user.is_admin_role:
            qs = qs.filter(assignee=user)

        status_filter = self.request.query_params.get("status")
        if status_filter:
            statuses = [s.strip() for s in status_filter.split(",") if s.strip()]
            qs = qs.filter(status__in=statuses)

        project_id = self.request.query_params.get("project")
        if project_id:
            qs = qs.filter(task__project_id=project_id)

        domain_id = self.request.query_params.get("domain")
        if domain_id:
            qs = qs.filter(task__domain_id=domain_id)

        assignee_id = self.request.query_params.get("assignee")
        if assignee_id and user.is_admin_role:
            qs = qs.filter(assignee_id=assignee_id)

        return qs.order_by("task__deadline", "-created_at")

    def _check_owner_or_admin(self, request, assignment):
        if not request.user.is_admin_role and assignment.assignee_id != request.user.id:
            raise PermissionDenied("You do not have access to this assignment.")

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def start(self, request, pk=None):
        assignment = TaskAssignment.objects.select_for_update().select_related("task").get(pk=pk)
        if assignment.assignee_id != request.user.id and not request.user.is_admin_role:
            raise PermissionDenied("Only the assigned user can start this task.")
        if assignment.status not in (
            TaskAssignment.Status.ASSIGNED,
            TaskAssignment.Status.IMPROVEMENT_REQUIRED,
        ):
            return Response(
                {"detail": f"Cannot start a task in '{assignment.status}' status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        prev = assignment.status
        assignment.status = TaskAssignment.Status.IN_PROGRESS
        if not assignment.started_at:
            assignment.started_at = timezone.now()
        assignment.save(update_fields=["status", "started_at", "updated_at"])
        _record_transition(
            assignment,
            prev,
            TaskAssignment.Status.IN_PROGRESS,
            request.user,
            note="Started working on task.",
        )
        return Response(TaskAssignmentDetailSerializer(assignment).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def submit(self, request, pk=None):
        assignment = TaskAssignment.objects.select_for_update().select_related("task", "assignee").get(pk=pk)
        if assignment.assignee_id != request.user.id:
            raise PermissionDenied("Only the assigned user can submit work for this assignment.")

        if assignment.status not in (
            TaskAssignment.Status.IN_PROGRESS,
            TaskAssignment.Status.IMPROVEMENT_REQUIRED,
        ):
            return Response(
                {"detail": "You can only submit work when the task is In Progress or requires improvements."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = SubmissionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        now = timezone.now()
        last_version = assignment.submissions.aggregate(m=Max("version"))["m"] or 0
        submission = Submission.objects.create(
            assignment=assignment,
            version=last_version + 1,
            output_url=serializer.validated_data["output_url"],
            comments=serializer.validated_data.get("comments", ""),
            submitted_by=request.user,
            submitted_at=now,
            review_status=Submission.ReviewStatus.PENDING,
        )

        prev = assignment.status
        assignment.status = TaskAssignment.Status.UNDER_REVIEW
        if not assignment.started_at:
            assignment.started_at = now
        if not assignment.first_submitted_at:
            assignment.first_submitted_at = now
        assignment.final_submitted_at = now
        assignment.last_review_started_at = now
        assignment.save(
            update_fields=[
                "status",
                "started_at",
                "first_submitted_at",
                "final_submitted_at",
                "last_review_started_at",
                "updated_at",
            ]
        )

        _record_transition(
            assignment,
            prev,
            TaskAssignment.Status.UNDER_REVIEW,
            request.user,
            note=f"Submitted v{submission.version}: {submission.output_url}",
        )
        _notify_admins(
            Notification.Kind.SUBMISSION_RECEIVED,
            f"Submission ready for review: {assignment.task.title}",
            f"{request.user.username} submitted v{submission.version} for '{assignment.task.title}'.",
            assignment=assignment,
        )

        return Response(TaskAssignmentDetailSerializer(assignment).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    @transaction.atomic
    def approve(self, request, pk=None):
        assignment = (
            TaskAssignment.objects.select_for_update()
            .select_related("task", "assignee")
            .get(pk=pk)
        )
        if assignment.is_scored or assignment.status == TaskAssignment.Status.COMPLETED:
            return Response(
                {"detail": "This assignment has already been approved and scored."},
                status=status.HTTP_409_CONFLICT,
            )
        if assignment.status != TaskAssignment.Status.UNDER_REVIEW:
            return Response(
                {"detail": "Only submissions currently Under Review can be approved."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        submission = assignment.submissions.filter(
            review_status=Submission.ReviewStatus.PENDING
        ).order_by("-version").first()
        if not submission:
            return Response(
                {"detail": "No pending submission found for this assignment."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        feedback = (request.data.get("feedback") or "").strip()
        now = timezone.now()

        # Score strictly using the user's FINAL ACCEPTED submission time and prior review pause duration
        points, late_days = calculate_final_points(
            deadline=assignment.task.deadline,
            final_submitted_at=submission.submitted_at,
            max_points=assignment.task.max_points,
            daily_penalty=assignment.task.daily_penalty,
            prior_review_paused_seconds=assignment.review_paused_seconds,
        )

        submission.review_status = Submission.ReviewStatus.APPROVED
        submission.admin_feedback = feedback
        submission.reviewed_by = request.user
        submission.reviewed_at = now
        submission.save(update_fields=["review_status", "admin_feedback", "reviewed_by", "reviewed_at"])

        prev = assignment.status
        assignment.status = TaskAssignment.Status.COMPLETED
        assignment.completed_at = now
        assignment.final_submitted_at = submission.submitted_at
        assignment.last_review_started_at = None
        assignment.points_awarded = points
        assignment.late_days = late_days
        assignment.is_scored = True
        assignment.save(
            update_fields=[
                "status",
                "completed_at",
                "final_submitted_at",
                "last_review_started_at",
                "points_awarded",
                "late_days",
                "is_scored",
                "updated_at",
            ]
        )

        note = f"Approved v{submission.version}. Awarded {points}/{assignment.task.max_points} pts ({late_days} late day(s))."
        if feedback:
            note += f" Feedback: {feedback}"
        _record_transition(
            assignment,
            prev,
            TaskAssignment.Status.COMPLETED,
            request.user,
            note=note,
        )
        _notify(
            assignment.assignee,
            Notification.Kind.SUBMISSION_APPROVED,
            f"Approved: {assignment.task.title}",
            f"Your submission v{submission.version} was approved for {points} points"
            + (f" ({late_days} late day penalty applied)." if late_days else " (on time)."),
            assignment=assignment,
        )

        return Response(TaskAssignmentDetailSerializer(assignment).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    @transaction.atomic
    def request_improvement(self, request, pk=None):
        assignment = (
            TaskAssignment.objects.select_for_update()
            .select_related("task", "assignee")
            .get(pk=pk)
        )
        if assignment.status != TaskAssignment.Status.UNDER_REVIEW:
            return Response(
                {"detail": "Improvements can only be requested for submissions Under Review."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        feedback = (request.data.get("feedback") or "").strip()
        if len(feedback) < 5:
            return Response(
                {"detail": "Please provide meaningful feedback (at least 5 characters) explaining what needs improvement."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        submission = assignment.submissions.filter(
            review_status=Submission.ReviewStatus.PENDING
        ).order_by("-version").first()
        now = timezone.now()
        if submission:
            submission.review_status = Submission.ReviewStatus.IMPROVEMENT_REQUIRED
            submission.admin_feedback = feedback
            submission.reviewed_by = request.user
            submission.reviewed_at = now
            submission.save(update_fields=["review_status", "admin_feedback", "reviewed_by", "reviewed_at"])

        # Pause accounting: add admin review wait time so user is not penalized for admin delay
        accumulate_review_pause(assignment, now)

        prev = assignment.status
        assignment.status = TaskAssignment.Status.IMPROVEMENT_REQUIRED
        assignment.save(
            update_fields=[
                "status",
                "review_paused_seconds",
                "last_review_started_at",
                "updated_at",
            ]
        )

        _record_transition(
            assignment,
            prev,
            TaskAssignment.Status.IMPROVEMENT_REQUIRED,
            request.user,
            note=f"Improvement requested: {feedback}",
        )
        _notify(
            assignment.assignee,
            Notification.Kind.IMPROVEMENT_REQUESTED,
            f"Improvement requested: {assignment.task.title}",
            feedback,
            assignment=assignment,
        )

        return Response(TaskAssignmentDetailSerializer(assignment).data)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def request_decline(self, request, pk=None):
        assignment = (
            TaskAssignment.objects.select_for_update()
            .select_related("task", "assignee")
            .get(pk=pk)
        )
        if assignment.assignee_id != request.user.id:
            raise PermissionDenied("Only the assigned user can request to decline this task.")

        if assignment.status in (
            TaskAssignment.Status.COMPLETED,
            TaskAssignment.Status.DECLINED,
            TaskAssignment.Status.DECLINE_REQUESTED,
        ):
            return Response(
                {"detail": f"Cannot request decline when status is '{assignment.status}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reason = (request.data.get("reason") or "").strip()
        prev = assignment.status

        # If currently under review, close the review wait interval
        if prev == TaskAssignment.Status.UNDER_REVIEW:
            accumulate_review_pause(assignment, timezone.now())

        DeclineRequest.objects.create(
            assignment=assignment,
            requested_by=request.user,
            reason=reason,
            previous_status=prev,
            status=DeclineRequest.Status.PENDING,
        )

        assignment.previous_status = prev
        assignment.status = TaskAssignment.Status.DECLINE_REQUESTED
        assignment.save(
            update_fields=[
                "previous_status",
                "status",
                "review_paused_seconds",
                "last_review_started_at",
                "updated_at",
            ]
        )

        _record_transition(
            assignment,
            prev,
            TaskAssignment.Status.DECLINE_REQUESTED,
            request.user,
            note=reason or "Requested to decline task.",
        )
        _notify_admins(
            Notification.Kind.DECLINE_REQUESTED,
            f"Decline requested: {assignment.task.title}",
            f"{request.user.username} requested to decline '{assignment.task.title}'."
            + (f" Reason: {reason}" if reason else ""),
            assignment=assignment,
        )

        return Response(TaskAssignmentDetailSerializer(assignment).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    @transaction.atomic
    def decide_decline(self, request, pk=None):
        assignment = (
            TaskAssignment.objects.select_for_update()
            .select_related("task", "assignee")
            .get(pk=pk)
        )
        if assignment.status != TaskAssignment.Status.DECLINE_REQUESTED:
            return Response(
                {"detail": "There is no pending decline request for this assignment."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        decision = (request.data.get("decision") or "").strip().lower()
        admin_note = (request.data.get("admin_note") or "").strip()
        if decision not in ("approve", "reject"):
            return Response(
                {"detail": "Decision must be 'approve' or 'reject'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        decline_req = assignment.decline_requests.filter(
            status=DeclineRequest.Status.PENDING
        ).order_by("-created_at").first()

        now = timezone.now()
        prev = assignment.status

        if decision == "approve":
            if decline_req:
                decline_req.status = DeclineRequest.Status.APPROVED
                decline_req.admin_note = admin_note
                decline_req.decided_by = request.user
                decline_req.decided_at = now
                decline_req.save()

            assignment.status = TaskAssignment.Status.DECLINED
            assignment.declined_at = now
            assignment.save(update_fields=["status", "declined_at", "updated_at"])

            _record_transition(
                assignment,
                prev,
                TaskAssignment.Status.DECLINED,
                request.user,
                note=admin_note or "Decline request approved.",
            )
            _notify(
                assignment.assignee,
                Notification.Kind.DECLINE_DECISION,
                f"Decline approved: {assignment.task.title}",
                admin_note or "Your request to decline this task was approved.",
                assignment=assignment,
            )
        else:
            restore_status = (
                decline_req.previous_status
                if decline_req and decline_req.previous_status
                else (assignment.previous_status or TaskAssignment.Status.ASSIGNED)
            )
            if decline_req:
                decline_req.status = DeclineRequest.Status.REJECTED
                decline_req.admin_note = admin_note
                decline_req.decided_by = request.user
                decline_req.decided_at = now
                decline_req.save()

            assignment.status = restore_status
            if restore_status == TaskAssignment.Status.UNDER_REVIEW:
                assignment.last_review_started_at = now
            assignment.save(update_fields=["status", "last_review_started_at", "updated_at"])

            _record_transition(
                assignment,
                prev,
                restore_status,
                request.user,
                note=admin_note or "Decline request rejected. Task restored.",
            )
            _notify(
                assignment.assignee,
                Notification.Kind.DECLINE_DECISION,
                f"Decline rejected: {assignment.task.title}",
                admin_note or "Your decline request was rejected. Please continue working on this task.",
                assignment=assignment,
            )

        return Response(TaskAssignmentDetailSerializer(assignment).data)

    @action(detail=True, methods=["get", "post"])
    def comments(self, request, pk=None):
        assignment = self.get_object()
        self._check_owner_or_admin(request, assignment)

        if request.method == "GET":
            return Response(CommentSerializer(assignment.comments.select_related("author"), many=True).data)

        body = (request.data.get("body") or "").strip()
        if not body:
            return Response({"detail": "Comment cannot be empty."}, status=400)

        comment = Comment.objects.create(
            assignment=assignment,
            author=request.user,
            body=body,
        )

        # Notify the opposite party
        if request.user.is_admin_role:
            _notify(
                assignment.assignee,
                Notification.Kind.COMMENT_ADDED,
                f"New comment on {assignment.task.title}",
                f"{request.user.username}: {body[:120]}",
                assignment=assignment,
            )
        else:
            _notify_admins(
                Notification.Kind.COMMENT_ADDED,
                f"New comment on {assignment.task.title}",
                f"{request.user.username}: {body[:120]}",
                assignment=assignment,
            )

        return Response(CommentSerializer(comment).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def transition(self, request, pk=None):
        """
        Strict Kanban transition endpoint.
        Only allows valid role-permitted moves; NEVER bypasses submission or review workflows.
        """
        assignment = TaskAssignment.objects.select_for_update().select_related("task").get(pk=pk)
        self._check_owner_or_admin(request, assignment)

        target_status = (request.data.get("status") or "").strip()
        if target_status == assignment.status:
            return Response(TaskAssignmentDetailSerializer(assignment).data)

        if target_status == TaskAssignment.Status.IN_PROGRESS:
            if assignment.status in (
                TaskAssignment.Status.ASSIGNED,
                TaskAssignment.Status.IMPROVEMENT_REQUIRED,
            ):
                return self.start(request, pk=pk)
            return Response(
                {"detail": "Only Assigned or Improvement Required tasks can move to In Progress."},
                status=400,
            )

        if target_status == TaskAssignment.Status.UNDER_REVIEW:
            return Response(
                {"detail": "Submit a valid output URL through the submission dialog to move a task Under Review."},
                status=400,
            )

        if target_status == TaskAssignment.Status.COMPLETED:
            return Response(
                {"detail": "Tasks can only be marked Completed via administrator approval."},
                status=403 if not request.user.is_admin_role else 400,
            )

        if target_status == TaskAssignment.Status.IMPROVEMENT_REQUIRED:
            if not request.user.is_admin_role:
                return Response({"detail": "Only administrators can request improvements."}, status=403)
            return Response(
                {"detail": "Use the review dialog with required feedback to request improvements."},
                status=400,
            )

        if target_status in (TaskAssignment.Status.DECLINED, TaskAssignment.Status.DECLINE_REQUESTED):
            return Response(
                {"detail": "Use the Request to Decline flow; declines require administrator approval."},
                status=400,
            )

        return Response(
            {"detail": f"Transition from '{assignment.status}' to '{target_status}' is not allowed."},
            status=400,
        )


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------

class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsApprovedUser]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user).order_by("-created_at")[:50]

    @action(detail=True, methods=["post"])
    def mark_read(self, request, pk=None):
        notification = Notification.objects.filter(pk=pk, recipient=request.user).first()
        if not notification:
            return Response({"detail": "Notification not found."}, status=404)
        notification.is_read = True
        notification.save(update_fields=["is_read"])
        return Response(NotificationSerializer(notification).data)

    @action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({"detail": "All notifications marked as read."})


# ---------------------------------------------------------------------------
# Dashboards, Leaderboard, Decline Queue, AI/ML Advisory Prediction
# ---------------------------------------------------------------------------

@api_view(["GET"])
@permission_classes([IsAdminRole])
def admin_dashboard(request):
    total_users = User.objects.filter(
        role=User.Role.USER,
        approval_status=User.ApprovalStatus.APPROVED,
    ).count()
    active_projects = Project.objects.filter(status=Project.Status.ACTIVE).count()
    total_tasks = Task.objects.count()
    completed_assignments = TaskAssignment.objects.filter(
        status=TaskAssignment.Status.COMPLETED
    ).count()
    pending_registrations = User.objects.filter(
        role=User.Role.USER,
        approval_status=User.ApprovalStatus.PENDING,
    ).count()
    pending_reviews = TaskAssignment.objects.filter(
        status=TaskAssignment.Status.UNDER_REVIEW
    ).count()
    pending_declines = TaskAssignment.objects.filter(
        status=TaskAssignment.Status.DECLINE_REQUESTED
    ).count()

    recent_assignments = TaskAssignment.objects.select_related(
        "task", "task__project", "task__domain", "assignee", "assignee__domain"
    ).prefetch_related("submissions", "comments").order_by("-created_at")[:6]

    upcoming_deadlines = TaskAssignment.objects.filter(
        status__in=[
            TaskAssignment.Status.ASSIGNED,
            TaskAssignment.Status.IN_PROGRESS,
            TaskAssignment.Status.IMPROVEMENT_REQUIRED,
        ],
        task__deadline__gte=timezone.now(),
    ).select_related(
        "task", "task__project", "task__domain", "assignee", "assignee__domain"
    ).prefetch_related("submissions", "comments").order_by("task__deadline")[:6]

    recent_activity = StatusTransition.objects.select_related(
        "assignment", "assignment__task", "changed_by"
    ).order_by("-created_at")[:10]

    pending_reg_list = User.objects.filter(
        role=User.Role.USER,
        approval_status=User.ApprovalStatus.PENDING,
    ).select_related("domain").order_by("-created_at")[:5]

    pending_review_list = TaskAssignment.objects.filter(
        status=TaskAssignment.Status.UNDER_REVIEW
    ).select_related(
        "task", "task__project", "task__domain", "assignee", "assignee__domain"
    ).prefetch_related("submissions", "comments").order_by("updated_at")[:5]

    return Response(
        {
            "summary": {
                "total_users": total_users,
                "active_projects": active_projects,
                "total_tasks": total_tasks,
                "completed_tasks": completed_assignments,
                "pending_registrations": pending_registrations,
                "pending_reviews": pending_reviews,
                "pending_declines": pending_declines,
            },
            "recent_assignments": TaskAssignmentListSerializer(recent_assignments, many=True).data,
            "upcoming_deadlines": TaskAssignmentListSerializer(upcoming_deadlines, many=True).data,
            "pending_registration_list": UserDetailSerializer(pending_reg_list, many=True).data,
            "pending_review_list": TaskAssignmentListSerializer(pending_review_list, many=True).data,
            "recent_activity": [
                {
                    "id": item.id,
                    "assignment_id": item.assignment_id,
                    "task_title": item.assignment.task.title,
                    "from_status": item.from_status,
                    "to_status": item.to_status,
                    "changed_by_name": item.changed_by.username if item.changed_by else "System",
                    "note": item.note,
                    "created_at": item.created_at,
                }
                for item in recent_activity
            ],
        }
    )


@api_view(["GET"])
@permission_classes([IsApprovedUser])
def user_dashboard(request):
    user = request.user
    base_qs = TaskAssignment.objects.filter(assignee=user).select_related(
        "task", "task__project", "task__domain", "assignee", "assignee__domain"
    ).prefetch_related("submissions", "comments")

    assigned_count = base_qs.exclude(status=TaskAssignment.Status.DECLINED).count()
    in_progress_count = base_qs.filter(status=TaskAssignment.Status.IN_PROGRESS).count()
    pending_review_count = base_qs.filter(status=TaskAssignment.Status.UNDER_REVIEW).count()
    completed_count = base_qs.filter(status=TaskAssignment.Status.COMPLETED).count()
    total_points = (
        base_qs.filter(status=TaskAssignment.Status.COMPLETED, is_scored=True).aggregate(
            total=Sum("points_awarded")
        )["total"]
        or 0
    )

    upcoming = base_qs.filter(
        status__in=[
            TaskAssignment.Status.ASSIGNED,
            TaskAssignment.Status.IN_PROGRESS,
            TaskAssignment.Status.IMPROVEMENT_REQUIRED,
        ]
    ).order_by("task__deadline")[:5]

    recent = base_qs.order_by("-created_at")[:5]
    improvements = base_qs.filter(status=TaskAssignment.Status.IMPROVEMENT_REQUIRED).order_by("updated_at")[:5]

    activity = StatusTransition.objects.filter(
        assignment__assignee=user
    ).select_related("assignment__task", "changed_by").order_by("-created_at")[:8]

    return Response(
        {
            "summary": {
                "assigned_tasks": assigned_count,
                "in_progress": in_progress_count,
                "pending_review": pending_review_count,
                "completed_tasks": completed_count,
                "total_points": total_points,
                "improvements_count": improvements.count(),
            },
            "upcoming_deadlines": TaskAssignmentListSerializer(upcoming, many=True).data,
            "recent_assignments": TaskAssignmentListSerializer(recent, many=True).data,
            "improvements": TaskAssignmentListSerializer(improvements, many=True).data,
            "recent_activity": [
                {
                    "id": item.id,
                    "assignment_id": item.assignment_id,
                    "task_title": item.assignment.task.title,
                    "from_status": item.from_status,
                    "to_status": item.to_status,
                    "changed_by_name": item.changed_by.username if item.changed_by else "System",
                    "note": item.note,
                    "created_at": item.created_at,
                }
                for item in activity
            ],
        }
    )


@api_view(["GET"])
@permission_classes([IsApprovedUser])
def leaderboard(request):
    domain_id = request.query_params.get("domain")
    users = (
        User.objects.filter(
            role=User.Role.USER,
            approval_status=User.ApprovalStatus.APPROVED,
            is_active=True,
        )
        .select_related("domain")
    )
    if domain_id:
        users = users.filter(domain_id=domain_id)

    users = users.annotate(
        completed_tasks=Count(
            "assignments",
            filter=Q(assignments__status=TaskAssignment.Status.COMPLETED),
            distinct=True,
        ),
        total_points=Sum(
            "assignments__points_awarded",
            filter=Q(
                assignments__status=TaskAssignment.Status.COMPLETED,
                assignments__is_scored=True,
            ),
        ),
    )

    rows = []
    for u in users:
        rows.append(
            {
                "id": u.id,
                "username": u.username,
                "domain_id": u.domain_id,
                "domain_name": u.domain.name if u.domain else "Unassigned",
                "completed_tasks": u.completed_tasks,
                "total_points": u.total_points or 0,
            }
        )

    rows.sort(key=lambda r: (-r["total_points"], -r["completed_tasks"], r["username"].lower()))
    for idx, row in enumerate(rows, start=1):
        row["rank"] = idx

    return Response(rows)


@api_view(["GET"])
@permission_classes([IsAdminRole])
def pending_decline_requests(request):
    qs = DeclineRequest.objects.filter(
        status=DeclineRequest.Status.PENDING
    ).select_related(
        "assignment", "assignment__task", "assignment__task__project", "requested_by"
    ).order_by("-created_at")
    return Response(DeclineRequestSerializer(qs, many=True).data)


@api_view(["GET"])
@permission_classes([IsApprovedUser])
def domain_prediction(request, domain_id):
    if not Domain.objects.filter(pk=domain_id).exists():
        return Response({"detail": "Domain not found."}, status=404)
    return Response(get_advisory_prediction(domain_id))
