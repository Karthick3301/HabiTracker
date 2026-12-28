from datetime import date as DateType, datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=30, pattern=r"^[a-zA-Z0-9_]+$")
    password: str = Field(..., min_length=6, max_length=100)


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: int
    username: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


HabitFrequency = Literal["daily", "weekly", "monthly"]


class HabitCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    frequency: HabitFrequency = "daily"
    is_shared: bool = False


class HabitUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    frequency: Optional[HabitFrequency] = None
    is_shared: Optional[bool] = None


class HabitOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    frequency: HabitFrequency
    is_shared: bool
    created_at: datetime
    completed_today: bool = False
    completed_yesterday: bool = False
    current_streak: int = 0
    longest_streak: int = 0
    completion_rate_30d: float = 0.0

    model_config = {"from_attributes": True}


class CalendarDayOut(BaseModel):
    date: DateType
    habit_ids: list[int]


class CalendarResponse(BaseModel):
    year: int
    month: int
    habits: list[HabitOut]
    days: list[CalendarDayOut]


class DashboardSummary(BaseModel):
    today: DateType
    habits_completed_today: int
    habits_total: int
    best_current_streak: int
    todos_pending: int
    todos_due_today: int
    habits: list[HabitOut]
    todos: list["TodoOut"]


class FriendRequestCreate(BaseModel):
    username: str = Field(..., min_length=1, max_length=30)


class FriendItem(BaseModel):
    friendship_id: int
    user_id: int
    username: str
    status: str
    created_at: datetime


class FriendsOverview(BaseModel):
    friends: list[FriendItem]
    incoming_requests: list[FriendItem]
    outgoing_requests: list[FriendItem]


class SharedHabitOut(BaseModel):
    id: int
    title: str
    frequency: HabitFrequency
    current_streak: int
    longest_streak: int
    completion_rate_30d: float


class FriendProgressOut(BaseModel):
    username: str
    shared_habits: list[SharedHabitOut]


class LeaderboardEntry(BaseModel):
    rank: int
    username: str
    highest_current_streak: int
    best_habit_title: Optional[str] = None
    shared_daily_count: int
    is_me: bool


class CompletionRequest(BaseModel):
    date: Optional[DateType] = None


class TodoCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    due_date: Optional[DateType] = None


class TodoUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    is_done: Optional[bool] = None
    due_date: Optional[DateType] = None


class TodoOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    is_done: bool
    due_date: Optional[DateType]
    created_at: datetime

    model_config = {"from_attributes": True}
