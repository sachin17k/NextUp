"""
Advisory AI/ML extension readiness module.

Per product requirements:
- No external AI services.
- Never fabricate predictions or arbitrary scores.
- Only return estimates once sufficient completed historical task data exists.
- Predictions are strictly advisory and never assign tasks or alter points.
"""

from statistics import median
from typing import Any, Dict

from .models import TaskAssignment

MIN_HISTORY_COUNT = 10


def get_advisory_prediction(domain_id: int) -> Dict[str, Any]:
    completed_qs = (
        TaskAssignment.objects.filter(
            task__domain_id=domain_id,
            status=TaskAssignment.Status.COMPLETED,
            started_at__isnull=False,
            final_submitted_at__isnull=False,
        )
        .select_related("task")
        .order_by("-completed_at")[:100]
    )

    sample = list(completed_qs)
    count = len(sample)

    if count < MIN_HISTORY_COUNT:
        return {
            "available": False,
            "sample_size": count,
            "required_sample_size": MIN_HISTORY_COUNT,
            "message": "Not enough task history to generate a reliable prediction.",
            "estimated_completion_hours": None,
            "suggested_priority": None,
            "advisory_only": True,
        }

    durations_hours = []
    late_count = 0
    for item in sample:
        active_seconds = (item.final_submitted_at - item.started_at).total_seconds() - (
            item.review_paused_seconds or 0
        )
        if active_seconds > 0:
            durations_hours.append(active_seconds / 3600.0)
        if item.late_days > 0:
            late_count += 1

    if not durations_hours:
        return {
            "available": False,
            "sample_size": count,
            "required_sample_size": MIN_HISTORY_COUNT,
            "message": "Not enough task history to generate a reliable prediction.",
            "estimated_completion_hours": None,
            "suggested_priority": None,
            "advisory_only": True,
        }

    est_hours = round(median(durations_hours), 1)
    late_rate = late_count / count
    if late_rate >= 0.4:
        priority = "high"
    elif late_rate >= 0.15:
        priority = "medium"
    else:
        priority = "standard"

    return {
        "available": True,
        "sample_size": count,
        "required_sample_size": MIN_HISTORY_COUNT,
        "message": f"Estimate derived from {count} completed tasks in this domain (advisory only).",
        "estimated_completion_hours": est_hours,
        "suggested_priority": priority,
        "late_rate_percent": round(late_rate * 100, 1),
        "advisory_only": True,
    }
