from datetime import date, timedelta
from typing import Iterable

from app.utils import period_key, prev_period, today_ist


def calculate_streaks(
    completed_dates: Iterable[date],
    frequency: str,
    today: date | None = None,
) -> dict:
    """
    Calculate current_streak, longest_streak, and completion_rate_30d for a habit.

    Rules:
    - Consecutive periods are counted based on `frequency` (daily, weekly, monthly).
    - Weeks start on Monday.
    - An unfinished current period does not break the streak until it ends.
    """
    ref_today = today or today_ist()
    dates_set = set(completed_dates)
    periods = sorted({period_key(d, frequency) for d in dates_set})

    # Current streak: start from current period if done, else previous period
    current_p = period_key(ref_today, frequency)
    previous_p = prev_period(current_p, frequency)
    periods_set = set(periods)

    if current_p in periods_set:
        cursor = current_p
    elif previous_p in periods_set:
        cursor = previous_p
    else:
        cursor = None

    current_streak = 0
    while cursor is not None and cursor in periods_set:
        current_streak += 1
        cursor = prev_period(cursor, frequency)

    # Longest streak across all recorded periods
    longest_streak = 0
    run = 0
    last_p = None
    for p in periods:
        if last_p is not None and prev_period(p, frequency) == last_p:
            run += 1
        else:
            run = 1
        if run > longest_streak:
            longest_streak = run
        last_p = p

    # 30-day completion %: completed periods in [today - 29d, today] / total periods in window
    window_start = ref_today - timedelta(days=29)
    total_periods_in_window = {
        period_key(ref_today - timedelta(days=i), frequency) for i in range(30)
    }
    completed_periods_in_window = {
        period_key(d, frequency)
        for d in dates_set
        if window_start <= d <= ref_today
    }
    completion_rate_30d = round(
        (len(completed_periods_in_window) / len(total_periods_in_window)) * 100, 1
    )

    return {
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "completion_rate_30d": completion_rate_30d,
    }
