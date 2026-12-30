import math
from datetime import timedelta
from typing import Tuple


def calculate_final_points(
    *,
    deadline,
    final_submitted_at,
    max_points: int,
    daily_penalty: int,
    prior_review_paused_seconds: int = 0,
) -> Tuple[int, int]:
    """
    Compute (final_points, late_days) strictly from server timestamps.

    Rules:
    - Compare deadline against the user's FINAL ACCEPTED submission time, NOT admin approval time.
    - Subtract prior admin review pause duration (when submissions were waiting in `under_review`)
      so delays caused by the admin never penalize the user.
    - Active working time, including time spent making requested improvements, counts normally.
    - Points are floored at 0 and can never be negative.
    """
    effective_submitted_at = final_submitted_at - timedelta(
        seconds=max(0, int(prior_review_paused_seconds or 0))
    )
    delta_seconds = (effective_submitted_at - deadline).total_seconds()
    if delta_seconds <= 0:
        late_days = 0
    else:
        late_days = math.ceil(delta_seconds / 86400.0)

    final_points = max(0, int(max_points) - (late_days * int(daily_penalty)))
    return final_points, late_days


def accumulate_review_pause(assignment, ended_at) -> int:
    """
    Close the current `under_review` interval and return updated review_paused_seconds.
    """
    if not assignment.last_review_started_at:
        return assignment.review_paused_seconds
    elapsed = (ended_at - assignment.last_review_started_at).total_seconds()
    if elapsed > 0:
        assignment.review_paused_seconds += int(elapsed)
    assignment.last_review_started_at = None
    return assignment.review_paused_seconds
