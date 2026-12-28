from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Friendship, Habit, User
from app.schemas import (
    FriendItem,
    FriendProgressOut,
    FriendRequestCreate,
    FriendsOverview,
    LeaderboardEntry,
    SharedHabitOut,
)
from app.streaks import calculate_streaks
from app.utils import today_ist

router = APIRouter(prefix="/friends", tags=["friends"])


def _get_accepted_friend_ids(user_id: int, db: Session) -> list[int]:
    """Return user IDs of all accepted friends for `user_id`."""
    rows = (
        db.query(Friendship)
        .filter(
            Friendship.status == "accepted",
            or_(Friendship.requester_id == user_id, Friendship.addressee_id == user_id),
        )
        .all()
    )
    return [
        row.addressee_id if row.requester_id == user_id else row.requester_id
        for row in rows
    ]


@router.get("", response_model=FriendsOverview)
def list_friends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(Friendship)
        .options(joinedload(Friendship.requester), joinedload(Friendship.addressee))
        .filter(
            or_(
                Friendship.requester_id == current_user.id,
                Friendship.addressee_id == current_user.id,
            )
        )
        .order_by(Friendship.created_at.desc())
        .all()
    )

    friends: list[FriendItem] = []
    incoming: list[FriendItem] = []
    outgoing: list[FriendItem] = []

    for row in rows:
        other = row.addressee if row.requester_id == current_user.id else row.requester
        item = FriendItem(
            friendship_id=row.id,
            user_id=other.id,
            username=other.username,
            status=row.status,
            created_at=row.created_at,
        )
        if row.status == "accepted":
            friends.append(item)
        elif row.addressee_id == current_user.id:
            incoming.append(item)
        else:
            outgoing.append(item)

    return FriendsOverview(
        friends=friends,
        incoming_requests=incoming,
        outgoing_requests=outgoing,
    )


@router.post("/request", response_model=FriendItem, status_code=status.HTTP_201_CREATED)
def send_friend_request(
    data: FriendRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_username = data.username.strip().lower()
    if target_username == current_user.username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot send a friend request to yourself",
        )

    target_user = db.query(User).filter(User.username == target_username).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Block if a row already exists between the two users in either direction
    existing = (
        db.query(Friendship)
        .filter(
            or_(
                and_(
                    Friendship.requester_id == current_user.id,
                    Friendship.addressee_id == target_user.id,
                ),
                and_(
                    Friendship.requester_id == target_user.id,
                    Friendship.addressee_id == current_user.id,
                ),
            )
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A friend request or friendship already exists with this user",
        )

    friendship = Friendship(
        requester_id=current_user.id,
        addressee_id=target_user.id,
        status="pending",
    )
    db.add(friendship)
    db.commit()
    db.refresh(friendship)

    return FriendItem(
        friendship_id=friendship.id,
        user_id=target_user.id,
        username=target_user.username,
        status=friendship.status,
        created_at=friendship.created_at,
    )


@router.post("/{friendship_id}/accept", response_model=FriendItem)
def accept_friend_request(
    friendship_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    friendship = (
        db.query(Friendship)
        .options(joinedload(Friendship.requester))
        .filter(Friendship.id == friendship_id)
        .first()
    )
    if not friendship:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Friend request not found")

    if friendship.addressee_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the recipient can accept a friend request",
        )

    if friendship.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Friend request is already accepted",
        )

    friendship.status = "accepted"
    db.commit()
    db.refresh(friendship)

    return FriendItem(
        friendship_id=friendship.id,
        user_id=friendship.requester.id,
        username=friendship.requester.username,
        status=friendship.status,
        created_at=friendship.created_at,
    )


@router.delete("/{friendship_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_or_reject_friend(
    friendship_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    friendship = db.query(Friendship).filter(Friendship.id == friendship_id).first()
    if not friendship:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Friendship not found")

    if current_user.id not in (friendship.requester_id, friendship.addressee_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not allowed to modify this friendship",
        )

    db.delete(friendship)
    db.commit()


@router.get("/leaderboard", response_model=list[LeaderboardEntry])
def get_leaderboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = today_ist()
    friend_ids = _get_accepted_friend_ids(current_user.id, db)
    participant_ids = [current_user.id, *friend_ids]

    users = db.query(User).filter(User.id.in_(participant_ids)).all()
    shared_daily_habits = (
        db.query(Habit)
        .options(joinedload(Habit.completions))
        .filter(
            Habit.user_id.in_(participant_ids),
            Habit.is_shared.is_(True),
            Habit.frequency == "daily",
        )
        .all()
    )

    habits_by_user: dict[int, list[Habit]] = {uid: [] for uid in participant_ids}
    for habit in shared_daily_habits:
        habits_by_user[habit.user_id].append(habit)

    raw_entries = []
    for user in users:
        user_habits = habits_by_user.get(user.id, [])
        best_streak = 0
        best_title = None
        for h in user_habits:
            dates = [c.completed_date for c in h.completions]
            stats = calculate_streaks(dates, "daily", today=today)
            if stats["current_streak"] > best_streak or (
                stats["current_streak"] == best_streak and best_title is None
            ):
                best_streak = stats["current_streak"]
                best_title = h.title

        raw_entries.append(
            {
                "username": user.username,
                "highest_current_streak": best_streak,
                "best_habit_title": best_title,
                "shared_daily_count": len(user_habits),
                "is_me": user.id == current_user.id,
            }
        )

    raw_entries.sort(
        key=lambda e: (-e["highest_current_streak"], -e["shared_daily_count"], e["username"])
    )

    return [
        LeaderboardEntry(rank=idx + 1, **entry)
        for idx, entry in enumerate(raw_entries)
    ]


@router.get("/{username}/habits", response_model=FriendProgressOut)
def get_friend_shared_habits(
    username: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_username = username.strip().lower()
    friend = db.query(User).filter(User.username == target_username).first()
    if not friend:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    friend_ids = _get_accepted_friend_ids(current_user.id, db)
    if friend.id not in friend_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view shared habits of accepted friends",
        )

    today = today_ist()
    habits = (
        db.query(Habit)
        .options(joinedload(Habit.completions))
        .filter(Habit.user_id == friend.id, Habit.is_shared.is_(True))
        .order_by(Habit.created_at.desc())
        .all()
    )

    shared = []
    for h in habits:
        dates = [c.completed_date for c in h.completions]
        stats = calculate_streaks(dates, h.frequency, today=today)
        shared.append(
            SharedHabitOut(
                id=h.id,
                title=h.title,
                frequency=h.frequency,
                current_streak=stats["current_streak"],
                longest_streak=stats["longest_streak"],
                completion_rate_30d=stats["completion_rate_30d"],
            )
        )

    return FriendProgressOut(username=friend.username, shared_habits=shared)
