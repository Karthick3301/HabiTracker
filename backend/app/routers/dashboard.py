from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Habit, Todo, User
from app.routers.habits import serialize_habit
from app.schemas import DashboardSummary
from app.utils import today_ist

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardSummary)
def get_dashboard(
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
    serialized_habits = [serialize_habit(h, today) for h in habits]

    pending_todos = (
        db.query(Todo)
        .filter(Todo.user_id == current_user.id, Todo.is_done.is_(False))
        .order_by(Todo.due_date.asc().nulls_last(), Todo.created_at.desc())
        .all()
    )

    habits_completed_today = sum(1 for h in serialized_habits if h.completed_today)
    best_current_streak = max((h.current_streak for h in serialized_habits), default=0)
    todos_due_today = sum(1 for t in pending_todos if t.due_date == today)

    return DashboardSummary(
        today=today,
        habits_completed_today=habits_completed_today,
        habits_total=len(serialized_habits),
        best_current_streak=best_current_streak,
        todos_pending=len(pending_todos),
        todos_due_today=todos_due_today,
        habits=serialized_habits,
        todos=pending_todos,
    )
