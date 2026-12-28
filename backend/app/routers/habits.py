from calendar import monthrange
from collections import defaultdict
from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Habit, HabitCompletion, User
from app.schemas import (
    CalendarDayOut,
    CalendarResponse,
    CompletionRequest,
    HabitCreate,
    HabitOut,
    HabitUpdate,
)
from app.streaks import calculate_streaks
from app.utils import today_ist, validate_completion_date

router = APIRouter(prefix="/habits", tags=["habits"])


def _get_owned_habit(habit_id: int, user_id: int, db: Session) -> Habit:
    """Fetch a habit and verify it belongs to the current user."""
    habit = (
        db.query(Habit)
        .options(joinedload(Habit.completions))
        .filter(Habit.id == habit_id, Habit.user_id == user_id)
        .first()
    )
    if not habit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found")
    return habit


def serialize_habit(habit: Habit, today: date) -> HabitOut:
    """Convert a Habit ORM object into HabitOut with completion flags and streak stats."""
    yesterday = today - timedelta(days=1)
    completed_dates = [c.completed_date for c in habit.completions]
    completed_set = set(completed_dates)
    stats = calculate_streaks(completed_dates, habit.frequency, today=today)
    return HabitOut(
        id=habit.id,
        title=habit.title,
        description=habit.description,
        frequency=habit.frequency,
        is_shared=habit.is_shared,
        created_at=habit.created_at,
        completed_today=today in completed_set,
        completed_yesterday=yesterday in completed_set,
        current_streak=stats["current_streak"],
        longest_streak=stats["longest_streak"],
        completion_rate_30d=stats["completion_rate_30d"],
    )


@router.get("", response_model=list[HabitOut])
def list_habits(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = today_ist()
    habits = (
        db.query(Habit)
        .options(joinedload(Habit.completions))
        .filter(Habit.user_id == current_user.id)
        .order_by(Habit.created_at.desc())
        .all()
    )
    return [serialize_habit(h, today) for h in habits]


@router.get("/calendar", response_model=CalendarResponse)
def get_habit_calendar(
    year: Optional[int] = Query(default=None, ge=2000, le=2100),
    month: Optional[int] = Query(default=None, ge=1, le=12),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = today_ist()
    target_year = year or today.year
    target_month = month or today.month
    _, num_days = monthrange(target_year, target_month)
    first_day = date(target_year, target_month, 1)
    last_day = date(target_year, target_month, num_days)

    habits = (
        db.query(Habit)
        .options(joinedload(Habit.completions))
        .filter(Habit.user_id == current_user.id)
        .order_by(Habit.created_at.asc())
        .all()
    )

    by_day: dict[date, list[int]] = defaultdict(list)
    for habit in habits:
        for comp in habit.completions:
            if first_day <= comp.completed_date <= last_day:
                by_day[comp.completed_date].append(habit.id)

    days = [
        CalendarDayOut(date=d, habit_ids=h_ids)
        for d, h_ids in sorted(by_day.items())
    ]

    return CalendarResponse(
        year=target_year,
        month=target_month,
        habits=[serialize_habit(h, today) for h in habits],
        days=days,
    )


@router.post("", response_model=HabitOut, status_code=status.HTTP_201_CREATED)
def create_habit(
    data: HabitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = Habit(
        user_id=current_user.id,
        title=data.title.strip(),
        description=data.description.strip() if data.description else None,
        frequency=data.frequency,
        is_shared=data.is_shared,
    )
    db.add(habit)
    db.commit()
    db.refresh(habit)
    return serialize_habit(habit, today_ist())


@router.patch("/{habit_id}", response_model=HabitOut)
def update_habit(
    habit_id: int,
    data: HabitUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_owned_habit(habit_id, current_user.id, db)

    if data.title is not None:
        habit.title = data.title.strip()
    if data.description is not None:
        habit.description = data.description.strip() or None
    if data.frequency is not None:
        habit.frequency = data.frequency
    if data.is_shared is not None:
        habit.is_shared = data.is_shared

    db.commit()
    db.refresh(habit)
    return serialize_habit(habit, today_ist())


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_owned_habit(habit_id, current_user.id, db)
    db.delete(habit)
    db.commit()


@router.post("/{habit_id}/complete", response_model=HabitOut)
def complete_habit(
    habit_id: int,
    body: Optional[CompletionRequest] = Body(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_owned_habit(habit_id, current_user.id, db)

    try:
        target_date = validate_completion_date(body.date if body else None)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    existing = (
        db.query(HabitCompletion)
        .filter(
            HabitCompletion.habit_id == habit.id,
            HabitCompletion.completed_date == target_date,
        )
        .first()
    )
    if not existing:
        db.add(HabitCompletion(habit_id=habit.id, completed_date=target_date))
        db.commit()
        db.refresh(habit)

    return serialize_habit(habit, today_ist())


@router.delete("/{habit_id}/complete", response_model=HabitOut)
def undo_habit_completion(
    habit_id: int,
    target_date: Optional[date] = Query(default=None, alias="date"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    habit = _get_owned_habit(habit_id, current_user.id, db)

    try:
        validated_date = validate_completion_date(target_date)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    existing = (
        db.query(HabitCompletion)
        .filter(
            HabitCompletion.habit_id == habit.id,
            HabitCompletion.completed_date == validated_date,
        )
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        db.refresh(habit)

    return serialize_habit(habit, today_ist())
