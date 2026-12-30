from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import URLValidator
from rest_framework import serializers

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


class DomainSerializer(serializers.ModelSerializer):
    user_count = serializers.SerializerMethodField()
    project_count = serializers.SerializerMethodField()
    task_count = serializers.SerializerMethodField()
    is_referenced = serializers.SerializerMethodField()

    class Meta:
        model = Domain
        fields = (
            "id",
            "name",
            "description",
            "is_active",
            "user_count",
            "project_count",
            "task_count",
            "is_referenced",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def get_user_count(self, obj):
        return obj.users.count()

    def get_project_count(self, obj):
        return obj.projects.count()

    def get_task_count(self, obj):
        return obj.tasks.count()

    def get_is_referenced(self, obj):
        return obj.is_referenced


class PublicDomainSerializer(serializers.ModelSerializer):
    class Meta:
        model = Domain
        fields = ("id", "name", "description")


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(min_length=3, max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    domain_id = serializers.IntegerField()

    def validate_username(self, value):
        cleaned = value.strip()
        if " " in cleaned:
            raise serializers.ValidationError("Username cannot contain spaces.")
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return cleaned

    def validate_domain_id(self, value):
        try:
            domain = Domain.objects.get(pk=value, is_active=True)
        except Domain.DoesNotExist:
            raise serializers.ValidationError("Please select a valid active domain.")
        self._domain = domain
        return value

    def validate(self, attrs):
        confirm = attrs.get("confirm_password")
        if confirm is not None and confirm != "" and attrs["password"] != confirm:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        try:
            validate_password(attrs["password"])
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            username=validated_data["username"],
            password=validated_data["password"],
            role=User.Role.USER,
            approval_status=User.ApprovalStatus.PENDING,
            domain=self._domain,
            is_active=True,
        )


class UserSummarySerializer(serializers.ModelSerializer):
    domain_name = serializers.CharField(source="domain.name", read_only=True, default=None)

    class Meta:
        model = User
        fields = ("id", "username", "role", "approval_status", "domain", "domain_name", "is_active")


class UserDetailSerializer(serializers.ModelSerializer):
    domain_name = serializers.CharField(source="domain.name", read_only=True, default=None)
    assigned_count = serializers.SerializerMethodField()
    completed_count = serializers.SerializerMethodField()
    total_points = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "role",
            "approval_status",
            "domain",
            "domain_name",
            "is_active",
            "approved_at",
            "rejection_reason",
            "created_at",
            "assigned_count",
            "completed_count",
            "total_points",
        )
        read_only_fields = (
            "id",
            "username",
            "role",
            "approved_at",
            "created_at",
            "assigned_count",
            "completed_count",
            "total_points",
        )

    def get_assigned_count(self, obj):
        if hasattr(obj, "assigned_count_agg"):
            return obj.assigned_count_agg
        return obj.assignments.exclude(status=TaskAssignment.Status.DECLINED).count()

    def get_completed_count(self, obj):
        if hasattr(obj, "completed_count_agg"):
            return obj.completed_count_agg
        return obj.assignments.filter(status=TaskAssignment.Status.COMPLETED).count()

    def get_total_points(self, obj):
        if hasattr(obj, "total_points_agg"):
            return obj.total_points_agg or 0
        from django.db.models import Sum
        return (
            obj.assignments.filter(status=TaskAssignment.Status.COMPLETED, is_scored=True).aggregate(
                total=Sum("points_awarded")
            )["total"]
            or 0
        )


class ProjectSerializer(serializers.ModelSerializer):
    domain_name = serializers.CharField(source="domain.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True, default=None)
    task_count = serializers.SerializerMethodField()
    assignment_count = serializers.SerializerMethodField()
    completed_assignment_count = serializers.SerializerMethodField()
    progress_percent = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = (
            "id",
            "name",
            "description",
            "domain",
            "domain_name",
            "start_date",
            "target_date",
            "status",
            "created_by",
            "created_by_name",
            "task_count",
            "assignment_count",
            "completed_assignment_count",
            "progress_percent",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_by", "created_at", "updated_at")

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        target = attrs.get("target_date", getattr(self.instance, "target_date", None))
        if start and target and target < start:
            raise serializers.ValidationError({"target_date": "Target date cannot be earlier than start date."})
        return attrs

    def _assignment_qs(self, obj):
        request = self.context.get("request")
        qs = TaskAssignment.objects.filter(task__project=obj).exclude(
            status=TaskAssignment.Status.DECLINED
        )
        if request and request.user.is_authenticated and not request.user.is_admin_role:
            qs = qs.filter(assignee=request.user)
        return qs

    def get_task_count(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated and not request.user.is_admin_role:
            return obj.tasks.filter(assignments__assignee=request.user).distinct().count()
        return obj.tasks.count()

    def get_assignment_count(self, obj):
        return self._assignment_qs(obj).count()

    def get_completed_assignment_count(self, obj):
        return self._assignment_qs(obj).filter(status=TaskAssignment.Status.COMPLETED).count()

    def get_progress_percent(self, obj):
        total = self._assignment_qs(obj).count()
        if total == 0:
            return 0
        done = self._assignment_qs(obj).filter(status=TaskAssignment.Status.COMPLETED).count()
        return round((done / total) * 100)


class SubmissionSerializer(serializers.ModelSerializer):
    submitted_by_name = serializers.CharField(source="submitted_by.username", read_only=True, default=None)
    reviewed_by_name = serializers.CharField(source="reviewed_by.username", read_only=True, default=None)

    class Meta:
        model = Submission
        fields = (
            "id",
            "assignment",
            "version",
            "output_url",
            "comments",
            "submitted_by",
            "submitted_by_name",
            "submitted_at",
            "review_status",
            "admin_feedback",
            "reviewed_by",
            "reviewed_by_name",
            "reviewed_at",
        )
        read_only_fields = (
            "id",
            "assignment",
            "version",
            "submitted_by",
            "submitted_at",
            "review_status",
            "admin_feedback",
            "reviewed_by",
            "reviewed_at",
        )


class SubmissionCreateSerializer(serializers.Serializer):
    output_url = serializers.CharField(max_length=1000)
    comments = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_output_url(self, value):
        url = value.strip()
        validator = URLValidator(schemes=["http", "https"])
        try:
            validator(url)
        except DjangoValidationError:
            raise serializers.ValidationError("Enter a valid URL starting with http:// or https://")
        return url


class CommentSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author.username", read_only=True, default="System")
    author_role = serializers.CharField(source="author.role", read_only=True, default="user")

    class Meta:
        model = Comment
        fields = ("id", "assignment", "author", "author_name", "author_role", "body", "created_at")
        read_only_fields = ("id", "assignment", "author", "created_at")


class DeclineRequestSerializer(serializers.ModelSerializer):
    requested_by_name = serializers.CharField(source="requested_by.username", read_only=True, default=None)
    decided_by_name = serializers.CharField(source="decided_by.username", read_only=True, default=None)
    task_title = serializers.CharField(source="assignment.task.title", read_only=True)
    project_name = serializers.CharField(source="assignment.task.project.name", read_only=True)

    class Meta:
        model = DeclineRequest
        fields = (
            "id",
            "assignment",
            "task_title",
            "project_name",
            "requested_by",
            "requested_by_name",
            "reason",
            "previous_status",
            "status",
            "admin_note",
            "decided_by",
            "decided_by_name",
            "decided_at",
            "created_at",
        )
        read_only_fields = (
            "id",
            "assignment",
            "requested_by",
            "previous_status",
            "status",
            "admin_note",
            "decided_by",
            "decided_at",
            "created_at",
        )


class StatusTransitionSerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source="changed_by.username", read_only=True, default="System")

    class Meta:
        model = StatusTransition
        fields = ("id", "from_status", "to_status", "changed_by", "changed_by_name", "note", "created_at")


class TaskAssignmentListSerializer(serializers.ModelSerializer):
    task_id = serializers.IntegerField(source="task.id", read_only=True)
    task_title = serializers.CharField(source="task.title", read_only=True)
    task_description = serializers.CharField(source="task.description", read_only=True)
    project_id = serializers.IntegerField(source="task.project_id", read_only=True)
    project_name = serializers.CharField(source="task.project.name", read_only=True)
    domain_id = serializers.IntegerField(source="task.domain_id", read_only=True)
    domain_name = serializers.CharField(source="task.domain.name", read_only=True)
    start_date = serializers.DateField(source="task.start_date", read_only=True)
    deadline = serializers.DateTimeField(source="task.deadline", read_only=True)
    max_points = serializers.IntegerField(source="task.max_points", read_only=True)
    daily_penalty = serializers.IntegerField(source="task.daily_penalty", read_only=True)
    assignee_name = serializers.CharField(source="assignee.username", read_only=True)
    assignee_domain = serializers.CharField(source="assignee.domain.name", read_only=True, default=None)
    is_overdue = serializers.BooleanField(read_only=True)
    submission_count = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    latest_submission_url = serializers.SerializerMethodField()
    latest_feedback = serializers.SerializerMethodField()

    class Meta:
        model = TaskAssignment
        fields = (
            "id",
            "task_id",
            "task_title",
            "task_description",
            "project_id",
            "project_name",
            "domain_id",
            "domain_name",
            "start_date",
            "deadline",
            "max_points",
            "daily_penalty",
            "assignee",
            "assignee_name",
            "assignee_domain",
            "status",
            "previous_status",
            "started_at",
            "first_submitted_at",
            "final_submitted_at",
            "completed_at",
            "declined_at",
            "review_paused_seconds",
            "points_awarded",
            "late_days",
            "is_scored",
            "is_overdue",
            "submission_count",
            "comment_count",
            "latest_submission_url",
            "latest_feedback",
            "created_at",
            "updated_at",
        )

    def get_submission_count(self, obj):
        return obj.submissions.count()

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_latest_submission_url(self, obj):
        sub = obj.submissions.first()
        return sub.output_url if sub else None

    def get_latest_feedback(self, obj):
        sub = obj.submissions.exclude(admin_feedback="").first()
        return sub.admin_feedback if sub else ""


class TaskAssignmentDetailSerializer(TaskAssignmentListSerializer):
    submissions = SubmissionSerializer(many=True, read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    decline_requests = DeclineRequestSerializer(many=True, read_only=True)
    transitions = StatusTransitionSerializer(many=True, read_only=True)
    prediction = serializers.SerializerMethodField()

    class Meta(TaskAssignmentListSerializer.Meta):
        fields = TaskAssignmentListSerializer.Meta.fields + (
            "submissions",
            "comments",
            "decline_requests",
            "transitions",
            "prediction",
        )

    def get_prediction(self, obj):
        from .prediction import get_advisory_prediction
        return get_advisory_prediction(obj.task.domain_id)


class TaskSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    domain_name = serializers.CharField(source="domain.name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True, default=None)
    assignee_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False,
    )
    assignments = TaskAssignmentListSerializer(many=True, read_only=True)
    assignment_count = serializers.SerializerMethodField()
    completed_count = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = (
            "id",
            "title",
            "description",
            "project",
            "project_name",
            "domain",
            "domain_name",
            "start_date",
            "deadline",
            "max_points",
            "daily_penalty",
            "created_by",
            "created_by_name",
            "assignee_ids",
            "assignments",
            "assignment_count",
            "completed_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_by", "created_at", "updated_at")

    def get_assignment_count(self, obj):
        return obj.assignments.count()

    def get_completed_count(self, obj):
        return obj.assignments.filter(status=TaskAssignment.Status.COMPLETED).count()

    def validate(self, attrs):
        max_points = attrs.get("max_points", getattr(self.instance, "max_points", 100))
        daily_penalty = attrs.get("daily_penalty", getattr(self.instance, "daily_penalty", 10))
        if max_points < 0:
            raise serializers.ValidationError({"max_points": "Maximum points cannot be negative."})
        if daily_penalty < 0:
            raise serializers.ValidationError({"daily_penalty": "Daily penalty cannot be negative."})
        return attrs


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ("id", "kind", "title", "message", "assignment", "is_read", "created_at")
        read_only_fields = ("id", "kind", "title", "message", "assignment", "created_at")
