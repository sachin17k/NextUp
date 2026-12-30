from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from portal.models import Domain, Project, Task, TaskAssignment, User
from portal.scoring import calculate_final_points


class ScoringUnitTests(TestCase):
    def test_on_time_full_points(self):
        deadline = timezone.now()
        points, late_days = calculate_final_points(
            deadline=deadline,
            final_submitted_at=deadline - timedelta(hours=2),
            max_points=100,
            daily_penalty=10,
        )
        self.assertEqual((points, late_days), (100, 0))

    def test_exact_late_day_penalties(self):
        deadline = timezone.now()
        for day, expected in [(1, 90), (2, 80), (3, 70), (5, 50), (12, 0)]:
            pts, late = calculate_final_points(
                deadline=deadline,
                final_submitted_at=deadline + timedelta(days=day),
                max_points=100,
                daily_penalty=10,
            )
            self.assertEqual(late, day)
            self.assertEqual(pts, expected)

    def test_review_pause_excludes_admin_delay(self):
        deadline = timezone.now()
        # User submitted 3 days after deadline, BUT 3 days were spent waiting for admin review
        pts, late = calculate_final_points(
            deadline=deadline,
            final_submitted_at=deadline + timedelta(days=3),
            max_points=100,
            daily_penalty=10,
            prior_review_paused_seconds=3 * 86400,
        )
        self.assertEqual((pts, late), (100, 0))


class PortalAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.domain_web = Domain.objects.create(name="Web Development", is_active=True)
        self.domain_ai = Domain.objects.create(name="AI / ML", is_active=True)
        self.domain_inactive = Domain.objects.create(name="Legacy", is_active=False)

        self.admin = User.objects.create_user(
            username="admin",
            password="StrongPassword123!",
            role=User.Role.ADMIN,
            approval_status=User.ApprovalStatus.APPROVED,
            is_staff=True,
            is_superuser=True,
        )
        self.user_a = User.objects.create_user(
            username="alice",
            password="StrongPassword123!",
            role=User.Role.USER,
            approval_status=User.ApprovalStatus.APPROVED,
            domain=self.domain_web,
        )
        self.user_b = User.objects.create_user(
            username="bob",
            password="StrongPassword123!",
            role=User.Role.USER,
            approval_status=User.ApprovalStatus.APPROVED,
            domain=self.domain_ai,
        )

        self.project = Project.objects.create(
            name="Core Platform",
            description="Main project",
            domain=self.domain_web,
            start_date=timezone.now().date(),
            target_date=timezone.now().date() + timedelta(days=14),
            created_by=self.admin,
        )

    def _login(self, username, password="StrongPassword123!"):
        res = self.client.post("/api/auth/login/", {"username": username, "password": password}, format="json")
        if res.status_code == 200:
            self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        return res

    def test_public_domains_exclude_inactive(self):
        res = self.client.get("/api/public/domains/")
        self.assertEqual(res.status_code, 200)
        names = [d["name"] for d in res.data]
        self.assertIn("Web Development", names)
        self.assertNotIn("Legacy", names)

    def test_registration_pending_blocked_until_approved(self):
        reg = self.client.post(
            "/api/auth/register/",
            {
                "username": "charlie",
                "password": "StrongPassword123!",
                "confirm_password": "StrongPassword123!",
                "domain_id": self.domain_web.id,
            },
            format="json",
        )
        self.assertEqual(reg.status_code, 201)
        self.assertEqual(reg.data["approval_status"], "pending")

        # Cannot log in while pending
        blocked = self._login("charlie")
        self.assertEqual(blocked.status_code, 403)
        self.assertEqual(blocked.data["code"], "pending_approval")

        # Admin approves
        charlie = User.objects.get(username="charlie")
        self._login("admin")
        approve = self.client.post(f"/api/users/{charlie.id}/approve/")
        self.assertEqual(approve.status_code, 200)

        # Now charlie can log in
        allowed = self._login("charlie")
        self.assertEqual(allowed.status_code, 200)

    def test_user_cannot_access_admin_endpoints(self):
        self._login("alice")
        self.assertEqual(self.client.get("/api/dashboard/admin/").status_code, 403)
        self.assertEqual(self.client.get("/api/users/").status_code, 403)
        self.assertEqual(self.client.post("/api/domains/", {"name": "Hack"}, format="json").status_code, 403)

    def test_referenced_domain_cannot_be_deleted(self):
        self._login("admin")
        res = self.client.delete(f"/api/domains/{self.domain_web.id}/")
        self.assertEqual(res.status_code, 409)
        # Unused inactive domain CAN be deleted
        ok = self.client.delete(f"/api/domains/{self.domain_inactive.id}/")
        self.assertEqual(ok.status_code, 204)

    def test_multi_user_task_lifecycle_and_scoring(self):
        self._login("admin")
        deadline = (timezone.now() + timedelta(days=3)).isoformat()
        task_res = self.client.post(
            "/api/tasks/",
            {
                "title": "Build API",
                "description": "Implement REST endpoints",
                "project": self.project.id,
                "domain": self.domain_web.id,
                "start_date": timezone.now().date().isoformat(),
                "deadline": deadline,
                "max_points": 100,
                "daily_penalty": 10,
                "assignee_ids": [self.user_a.id, self.user_b.id],
            },
            format="json",
        )
        self.assertEqual(task_res.status_code, 201)
        self.assertEqual(len(task_res.data["assignments"]), 2)

        a_alice = TaskAssignment.objects.get(task_id=task_res.data["id"], assignee=self.user_a)
        a_bob = TaskAssignment.objects.get(task_id=task_res.data["id"], assignee=self.user_b)

        # Bob cannot access Alice's assignment
        self._login("bob")
        self.assertEqual(self.client.get(f"/api/assignments/{a_alice.id}/").status_code, 404)

        # Alice starts and tries to bypass to Completed via Kanban transition -> blocked
        self._login("alice")
        self.assertEqual(self.client.post(f"/api/assignments/{a_alice.id}/start/").status_code, 200)
        bypass = self.client.post(
            f"/api/assignments/{a_alice.id}/transition/",
            {"status": "completed"},
            format="json",
        )
        self.assertEqual(bypass.status_code, 403)

        # Invalid URL rejected
        bad_sub = self.client.post(
            f"/api/assignments/{a_alice.id}/submit/",
            {"output_url": "not-a-url"},
            format="json",
        )
        self.assertEqual(bad_sub.status_code, 400)

        # Valid submission
        sub1 = self.client.post(
            f"/api/assignments/{a_alice.id}/submit/",
            {"output_url": "https://github.com/example/pr/1", "comments": "First try"},
            format="json",
        )
        self.assertEqual(sub1.status_code, 201)
        self.assertEqual(sub1.data["status"], "under_review")

        # Admin requests improvement (empty feedback rejected)
        self._login("admin")
        bad_imp = self.client.post(
            f"/api/assignments/{a_alice.id}/request_improvement/",
            {"feedback": ""},
            format="json",
        )
        self.assertEqual(bad_imp.status_code, 400)

        ok_imp = self.client.post(
            f"/api/assignments/{a_alice.id}/request_improvement/",
            {"feedback": "Add validation error messages."},
            format="json",
        )
        self.assertEqual(ok_imp.status_code, 200)
        self.assertEqual(ok_imp.data["status"], "improvement_required")

        # Alice resubmits (v2 preserved alongside v1)
        self._login("alice")
        sub2 = self.client.post(
            f"/api/assignments/{a_alice.id}/submit/",
            {"output_url": "https://github.com/example/pr/1-rev2", "comments": "Fixed validation"},
            format="json",
        )
        self.assertEqual(sub2.status_code, 201)
        self.assertEqual(len(sub2.data["submissions"]), 2)

        # Admin approves Alice
        self._login("admin")
        approve = self.client.post(
            f"/api/assignments/{a_alice.id}/approve/",
            {"feedback": "Looks great!"},
            format="json",
        )
        self.assertEqual(approve.status_code, 200)
        self.assertEqual(approve.data["status"], "completed")
        self.assertEqual(approve.data["points_awarded"], 100)

        # Duplicate approval blocked
        dup = self.client.post(f"/api/assignments/{a_alice.id}/approve/")
        self.assertEqual(dup.status_code, 409)

        # Bob's independent assignment is STILL assigned
        a_bob.refresh_from_db()
        self.assertEqual(a_bob.status, TaskAssignment.Status.ASSIGNED)

        # Decline request flow on Bob's assignment: reject restores status
        self._login("bob")
        dec_req = self.client.post(
            f"/api/assignments/{a_bob.id}/request_decline/",
            {"reason": "Out of bandwidth"},
            format="json",
        )
        self.assertEqual(dec_req.status_code, 200)
        self.assertEqual(dec_req.data["status"], "decline_requested")

        self._login("admin")
        dec_reject = self.client.post(
            f"/api/assignments/{a_bob.id}/decide_decline/",
            {"decision": "reject", "admin_note": "Please complete by Friday."},
            format="json",
        )
        self.assertEqual(dec_reject.status_code, 200)
        self.assertEqual(dec_reject.data["status"], "assigned")

        # Leaderboard reflects Alice's 100 pts
        lb = self.client.get("/api/leaderboard/")
        self.assertEqual(lb.status_code, 200)
        self.assertEqual(lb.data[0]["username"], "alice")
        self.assertEqual(lb.data[0]["total_points"], 100)

    def test_prediction_returns_insufficient_data_honestly(self):
        self._login("admin")
        res = self.client.get(f"/api/predictions/domain/{self.domain_web.id}/")
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.data["available"])
        self.assertIn("Not enough task history", res.data["message"])
