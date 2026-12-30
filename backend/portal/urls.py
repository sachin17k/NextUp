from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from . import views

router = DefaultRouter()
router.register(r"domains", views.DomainViewSet, basename="domain")
router.register(r"users", views.UserViewSet, basename="user")
router.register(r"projects", views.ProjectViewSet, basename="project")
router.register(r"tasks", views.TaskViewSet, basename="task")
router.register(r"assignments", views.TaskAssignmentViewSet, basename="assignment")
router.register(r"notifications", views.NotificationViewSet, basename="notification")

urlpatterns = [
    path("health/", views.health_check, name="health"),
    path("public/domains/", views.public_domains, name="public-domains"),
    path("auth/register/", views.register_user, name="auth-register"),
    path("auth/login/", views.login_view, name="auth-login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/logout/", views.logout_view, name="auth-logout"),
    path("auth/me/", views.me_view, name="auth-me"),
    path("dashboard/admin/", views.admin_dashboard, name="dashboard-admin"),
    path("dashboard/user/", views.user_dashboard, name="dashboard-user"),
    path("leaderboard/", views.leaderboard, name="leaderboard"),
    path("decline-requests/pending/", views.pending_decline_requests, name="pending-declines"),
    path("predictions/domain/<int:domain_id>/", views.domain_prediction, name="domain-prediction"),
    path("", include(router.urls)),
]
