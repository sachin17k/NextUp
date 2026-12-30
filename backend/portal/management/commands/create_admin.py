import os
from django.core.management.base import BaseCommand
from django.utils import timezone

from portal.models import User


class Command(BaseCommand):
    help = "Create or update an administrator account securely."

    def add_arguments(self, parser):
        parser.add_argument("--username", type=str, default=os.getenv("ADMIN_USERNAME", "admin"))
        parser.add_argument("--password", type=str, default=os.getenv("ADMIN_PASSWORD"))
        parser.add_argument("--email", type=str, default=os.getenv("ADMIN_EMAIL", "admin@example.com"))

    def handle(self, *args, **options):
        username = options["username"].strip()
        password = options["password"]
        email = options["email"].strip()

        if not password:
            self.stderr.write(
                self.style.ERROR("Password is required. Pass --password or set ADMIN_PASSWORD.")
            )
            return

        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                "email": email,
                "role": User.Role.ADMIN,
                "approval_status": User.ApprovalStatus.APPROVED,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
                "approved_at": timezone.now(),
            },
        )
        user.role = User.Role.ADMIN
        user.approval_status = User.ApprovalStatus.APPROVED
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        if email:
            user.email = email
        user.set_password(password)
        user.save()

        action = "Created" if created else "Updated"
        self.stdout.write(self.style.SUCCESS(f"{action} admin account '{username}'."))
