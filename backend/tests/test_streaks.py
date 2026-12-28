from datetime import date
from app.streaks import calculate_streaks


def test_empty_completions():
    result = calculate_streaks([], "daily", today=date(2026, 12, 27))
    assert result == {
        "current_streak": 0,
        "longest_streak": 0,
        "completion_rate_30d": 0.0,
    }


def test_daily_streak_completed_today():
    today = date(2026, 12, 27)
    dates = [date(2026, 12, 25), date(2026, 12, 26), date(2026, 12, 27)]
    result = calculate_streaks(dates, "daily", today=today)
    assert result["current_streak"] == 3
    assert result["longest_streak"] == 3
    assert result["completion_rate_30d"] == 10.0  # 3 / 30 * 100


def test_daily_streak_unfinished_today_keeps_yesterday_streak():
    today = date(2026, 12, 27)
    dates = [date(2026, 12, 24), date(2026, 12, 25), date(2026, 12, 26)]
    result = calculate_streaks(dates, "daily", today=today)
    assert result["current_streak"] == 3
    assert result["longest_streak"] == 3


def test_daily_streak_broken_when_yesterday_missed():
    today = date(2026, 12, 27)
    dates = [date(2026, 12, 20), date(2026, 12, 21), date(2026, 12, 22), date(2026, 12, 25)]
    result = calculate_streaks(dates, "daily", today=today)
    assert result["current_streak"] == 0
    assert result["longest_streak"] == 3


def test_weekly_streak_monday_start():
    # 2026-12-27 is a Sunday (week of Mon 2026-12-21)
    # Previous week: Mon 2026-12-14 to Sun 2026-12-20
    today = date(2026, 12, 27)
    dates = [
        date(2026, 12, 14),  # Mon of prev week
        date(2026, 12, 16),  # Wed of same prev week (should not double count)
        date(2026, 12, 27),  # Sun of current week
    ]
    result = calculate_streaks(dates, "weekly", today=today)
    assert result["current_streak"] == 2
    assert result["longest_streak"] == 2


def test_weekly_streak_unfinished_current_week():
    # 2026-12-28 is a Monday (new week), last completion was Sun 2026-12-27
    today = date(2026, 12, 28)
    dates = [date(2026, 12, 15), date(2026, 12, 27)]
    result = calculate_streaks(dates, "weekly", today=today)
    assert result["current_streak"] == 2
    assert result["longest_streak"] == 2


def test_monthly_streak_across_year_boundary():
    today = date(2027, 1, 10)
    dates = [
        date(2026, 11, 20),
        date(2026, 12, 5),
        date(2026, 12, 25),  # same month, shouldn't double count
    ]
    # Current month (Jan 2027) is unfinished, so Nov + Dec = streak of 2
    result = calculate_streaks(dates, "monthly", today=today)
    assert result["current_streak"] == 2
    assert result["longest_streak"] == 2
    assert result["completion_rate_30d"] == 50.0  # Dec completed, Jan not yet (1 of 2 months)
