from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from portal.models import (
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
from portal.scoring import calculate_final_points


class Command(BaseCommand):
    help = "Seed realistic development sample data (idempotent)."

    @transaction.atomic
    def handle(self, *args, **options):
        now = timezone.now()
        today = now.date()

        # 1. Domains
        domain_specs = [
            ("AI / ML", "Machine learning pipelines, evaluation, and applied research."),
            ("Web Development", "Frontend interfaces, REST APIs, and full-stack delivery."),
            ("App Development", "Mobile applications across iOS and Android."),
            ("Data Science", "Analytics, dashboards, and statistical modeling."),
            ("UI / UX", "Product design, systems, prototyping, and accessibility."),
            ("Cybersecurity", "Security audits, hardening, and incident readiness."),
        ]
        domains = {}
        for name, desc in domain_specs:
            domain, _ = Domain.objects.get_or_create(
                name=name, defaults={"description": desc, "is_active": True}
            )
            domains[name] = domain

        # 2. Admin (only created if missing)
        admin, created = User.objects.get_or_create(
            username="admin",
            defaults={
                "email": "admin@example.com",
                "role": User.Role.ADMIN,
                "approval_status": User.ApprovalStatus.APPROVED,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
                "approved_at": now,
            },
        )
        if created:
            admin.set_password("Admin@12345")
            admin.save()

        # 3. Sample users
        user_specs = [
            ("aarav", "Web Development", "approved"),
            ("maya", "UI / UX", "approved"),
            ("noah", "AI / ML", "approved"),
            ("elena", "Data Science", "approved"),
            ("liam", "Web Development", "approved"),
            ("sofia", "Cybersecurity", "pending"),
            ("kai", "App Development", "pending"),
        ]
        users = {}
        for uname, dname, status_val in user_specs:
            u, u_created = User.objects.get_or_create(
                username=uname,
                defaults={
                    "role": User.Role.USER,
                    "domain": domains[dname],
                    "approval_status": status_val,
                    "is_active": True,
                    "approved_at": now - timedelta(days=20) if status_val == "approved" else None,
                    "approved_by": admin if status_val == "approved" else None,
                },
            )
            if u_created:
                u.set_password("DemoUser@123")
                u.save()
            users[uname] = u

        # Stop early if demo projects already exist
        if Project.objects.exists():
            self.stdout.write(self.style.WARNING("Projects already exist; skipping duplicate seed."))
            return

        # 4. Projects
        p_web = Project.objects.create(
            name="Internal Portal Refresh",
            description="Rebuild internal workspace views with accessible navigation, dark/light tokens, and reliable API wiring.",
            domain=domains["Web Development"],
            start_date=today - timedelta(days=14),
            target_date=today + timedelta(days=16),
            status=Project.Status.ACTIVE,
            created_by=admin,
        )
        p_design = Project.objects.create(
            name="Design Token Standardization",
            description="Document typography scales, semantic status tokens, and responsive component patterns.",
            domain=domains["UI / UX"],
            start_date=today - timedelta(days=10),
            target_date=today + timedelta(days=12),
            status=Project.Status.ACTIVE,
            created_by=admin,
        )
        p_ml = Project.objects.create(
            name="Completion Time Forecasting",
            description="Prepare task history schema and baseline evaluation scripts for advisory completion estimates.",
            domain=domains["AI / ML"],
            start_date=today - timedelta(days=7),
            target_date=today + timedelta(days=24),
            status=Project.Status.ACTIVE,
            created_by=admin,
        )

        # 5. Tasks & Assignments (covering every lifecycle state)
        t1 = Task.objects.create(
            title="Implement JWT refresh interceptor",
            description="Add automatic access token refresh on 401 responses with single-flight locking and clean logout on expiry.",
            project=p_web,
            domain=domains["Web Development"],
            start_date=today - timedelta(days=8),
            deadline=now - timedelta(days=2),
            max_points=100,
            daily_penalty=10,
            created_by=admin,
        )
        # Completed on time for aarav
        sub_time_1 = now - timedelta(days=3)
        pts1, late1 = calculate_final_points(
            deadline=t1.deadline,
            final_submitted_at=sub_time_1,
            max_points=t1.max_points,
            daily_penalty=t1.daily_penalty,
        )
        a1 = TaskAssignment.objects.create(
            task=t1,
            assignee=users["aarav"],
            status=TaskAssignment.Status.COMPLETED,
            started_at=now - timedelta(days=7),
            first_submitted_at=sub_time_1,
            final_submitted_at=sub_time_1,
            completed_at=now - timedelta(days=2),
            points_awarded=pts1,
            late_days=late1,
            is_scored=True,
        )
        Submission.objects.create(
            assignment=a1,
            version=1,
            output_url="https://github.com/example-org/task-portal/pull/14",
            comments="Implemented token rotation with queued retry handling.",
            submitted_by=users["aarav"],
            submitted_at=sub_time_1,
            review_status=Submission.ReviewStatus.APPROVED,
            admin_feedback="Clean handling of concurrent expired requests.",
            reviewed_by=admin,
            reviewed_at=now - timedelta(days=2),
        )
        StatusTransition.objects.create(
            assignment=a1, from_status="under_review", to_status="completed", changed_by=admin,
            note=f"Approved v1 for {pts1} pts.",
        )

        # Completed 1 day late for liam (independent assignment on same task!)
        sub_time_2 = t1.deadline + timedelta(hours=10)
        pts2, late2 = calculate_final_points(
            deadline=t1.deadline,
            final_submitted_at=sub_time_2,
            max_points=t1.max_points,
            daily_penalty=t1.daily_penalty,
        )
        a2 = TaskAssignment.objects.create(
            task=t1,
            assignee=users["liam"],
            status=TaskAssignment.Status.COMPLETED,
            started_at=now - timedelta(days=6),
            first_submitted_at=sub_time_2,
            final_submitted_at=sub_time_2,
            completed_at=now - timedelta(hours=12),
            points_awarded=pts2,
            late_days=late2,
            is_scored=True,
        )
        Submission.objects.create(
            assignment=a2,
            version=1,
            output_url="https://github.com/example-org/task-portal/pull/19",
            comments="Added fallback redirect and unit tests for token expiry.",
            submitted_by=users["liam"],
            submitted_at=sub_time_2,
            review_status=Submission.ReviewStatus.APPROVED,
            admin_feedback="Solid test coverage.",
            reviewed_by=admin,
            reviewed_at=now - timedelta(hours=12),
        )

        # Under Review task for maya
        t2 = Task.objects.create(
            title="Audit light mode contrast ratios",
            description="Check every text/surface pair in light mode and update muted tokens to exceed WCAG 4.5:1.",
            project=p_design,
            domain=domains["UI / UX"],
            start_date=today - timedelta(days=5),
            deadline=now + timedelta(days=2),
            max_points=80,
            daily_penalty=10,
            created_by=admin,
        )
        a3 = TaskAssignment.objects.create(
            task=t2,
            assignee=users["maya"],
            status=TaskAssignment.Status.UNDER_REVIEW,
            started_at=now - timedelta(days=4),
            first_submitted_at=now - timedelta(hours=5),
            final_submitted_at=now - timedelta(hours=5),
            last_review_started_at=now - timedelta(hours=5),
        )
        Submission.objects.create(
            assignment=a3,
            version=1,
            output_url="https://www.figma.com/file/sample-contrast-audit",
            comments="Verified primary, muted, and semantic badge pairs across both themes.",
            submitted_by=users["maya"],
            submitted_at=now - timedelta(hours=5),
            review_status=Submission.ReviewStatus.PENDING,
        )
        Comment.objects.create(
            assignment=a3,
            author=users["maya"],
            body="Flagged badge warning text in light mode and shifted to darker amber ink.",
        )

        # Improvement Required task for aarav
        t3 = Task.objects.create(
            title="Build responsive leaderboard table",
            description="Support domain filtering, tabular numbers, and horizontal scroll safety on narrow screens.",
            project=p_web,
            domain=domains["Web Development"],
            start_date=today - timedelta(days=6),
            deadline=now + timedelta(days=1),
            max_points=100,
            daily_penalty=10,
            created_by=admin,
        )
        a4 = TaskAssignment.objects.create(
            task=t3,
            assignee=users["aarav"],
            status=TaskAssignment.Status.IMPROVEMENT_REQUIRED,
            started_at=now - timedelta(days=5),
            first_submitted_at=now - timedelta(days=2),
            final_submitted_at=now - timedelta(days=2),
            review_paused_seconds=3600 * 6,
        )
        Submission.objects.create(
            assignment=a4,
            version=1,
            output_url="https://github.com/example-org/task-portal/pull/22",
            comments="Initial responsive table and domain filter chips.",
            submitted_by=users["aarav"],
            submitted_at=now - timedelta(days=2),
            review_status=Submission.ReviewStatus.IMPROVEMENT_REQUIRED,
            admin_feedback="Please switch numeric columns to tabular-nums and prevent header wrapping at 375px.",
            reviewed_by=admin,
            reviewed_at=now - timedelta(days=1, hours=18),
        )
        Notification.objects.create(
            recipient=users["aarav"],
            kind=Notification.Kind.IMPROVEMENT_REQUESTED,
            title=f"Improvement requested: {t3.title}",
            message="Please switch numeric columns to tabular-nums and prevent header wrapping at 375px.",
            assignment=a4,
        )

        # In Progress task for noah
        t4 = Task.objects.create(
            title="Define feature extraction schema",
            description="Document which historical assignment fields feed the advisory duration estimator without leaking admin review delay.",
            project=p_ml,
            domain=domains["AI / ML"],
            start_date=today - timedelta(days=3),
            deadline=now + timedelta(days=5),
            max_points=120,
            daily_penalty=15,
            created_by=admin,
        )
        TaskAssignment.objects.create(
            task=t4,
            assignee=users["noah"],
            status=TaskAssignment.Status.IN_PROGRESS,
            started_at=now - timedelta(days=2),
        )

        # Assigned task for elena
        t5 = Task.objects.create(
            title="Validate weekly throughput export",
            description="Cross-check completed task counts and late-day distributions against the database query.",
            project=p_ml,
            domain=domains["Data Science"],
            start_date=today,
            deadline=now + timedelta(days=7),
            max_points=90,
            daily_penalty=10,
            created_by=admin,
        )
        TaskAssignment.objects.create(
            task=t5,
            assignee=users["elena"],
            status=TaskAssignment.Status.ASSIGNED,
        )

        # Decline Requested task for liam
        t6 = Task.objects.create(
            title="Prepare icon accessibility spec",
            description="Audit all interactive icons for aria-label coverage across the workspace.",
            project=p_design,
            domain=domains["UI / UX"],
            start_date=today - timedelta(days=1),
            deadline=now + timedelta(days=4),
            max_points=60,
            daily_penalty=10,
            created_by=admin,
        )
        a6 = TaskAssignment.objects.create(
            task=t6,
            assignee=users["liam"],
            status=TaskAssignment.Status.DECLINE_REQUESTED,
            previous_status=TaskAssignment.Status.ASSIGNED,
        )
        DeclineRequest.objects.create(
            assignment=a6,
            requested_by=users["liam"],
            reason="Currently prioritized on the Web Development refresh sprint.",
            previous_status=TaskAssignment.Status.ASSIGNED,
            status=DeclineRequest.Status.PENDING,
        )

        # Completed task for maya (gives balanced leaderboard)
        t7 = Task.objects.create(
            title="Ship DM Sans typography tokens",
            description="Publish CSS variables for DM Sans weights 400–700 with tight heading tracking and tabular numerals.",
            project=p_design,
            domain=domains["UI / UX"],
            start_date=today - timedelta(days=9),
            deadline=now - timedelta(days=3),
            max_points=100,
            daily_penalty=10,
            created_by=admin,
        )
        a7 = TaskAssignment.objects.create(
            task=t7,
            assignee=users["maya"],
            status=TaskAssignment.Status.COMPLETED,
            started_at=now - timedelta(days=8),
            first_submitted_at=now - timedelta(days=4),
            final_submitted_at=now - timedelta(days=4),
            completed_at=now - timedelta(days=3),
            points_awarded=100,
            late_days=0,
            is_scored=True,
        )
        Submission.objects.create(
            assignment=a7,
            version=1,
            output_url="https://github.com/example-org/task-portal/pull/9",
            comments="Added typography scale and verified across breakpoints.",
            submitted_by=users["maya"],
            submitted_at=now - timedelta(days=4),
            review_status=Submission.ReviewStatus.APPROVED,
            admin_feedback="Clean and consistent.",
            reviewed_by=admin,
            reviewed_at=now - timedelta(days=3),
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Seeded sample data successfully.\n"
                "  Admin: admin / Admin@12345\n"
                "  Approved Users: aarav, maya, noah, elena, liam (password: DemoUser@123)\n"
                "  Pending Users: sofia, kai (password: DemoUser@123)"
            )
        )
