from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")


def today_ist() -> date:
    """Return today's date in the Asia/Kolkata timezone."""
    return datetime.now(IST).date()


def validate_completion_date(target_date: date | None) -> date:
    """
    Ensure a habit completion/undo date is either today or yesterday (Asia/Kolkata).
    Defaults to today if no date is provided.
    """
    today = today_ist()
    if target_date is None:
        return today

    yesterday = today - timedelta(days=1)
    if target_date not in (today, yesterday):
        raise ValueError("Completions are only allowed for today or yesterday (Asia/Kolkata).")
    return target_date


def week_start(d: date) -> date:
    """Return the Monday of the week containing `d` (weeks start on Monday)."""
    return d - timedelta(days=d.weekday())


def month_start(d: date) -> date:
    """Return the first day of the month containing `d`."""
    return d.replace(day=1)


def period_key(d: date, frequency: str) -> date:
    """Map a date to the start date of its period based on habit frequency."""
    if frequency == "daily":
        return d
    if frequency == "weekly":
        return week_start(d)
    if frequency == "monthly":
        return month_start(d)
    raise ValueError(f"Unsupported frequency: {frequency}")


def prev_period(period_start: date, frequency: str) -> date:
    """Return the start date of the period immediately before `period_start`."""
    if frequency == "daily":
        return period_start - timedelta(days=1)
    if frequency == "weekly":
        return period_start - timedelta(days=7)
    if frequency == "monthly":
        if period_start.month == 1:
            return date(period_start.year - 1, 12, 1)
        return date(period_start.year, period_start.month - 1, 1)
    raise ValueError(f"Unsupported frequency: {frequency}")
