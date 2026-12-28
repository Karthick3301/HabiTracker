from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Todo, User
from app.schemas import TodoCreate, TodoOut, TodoUpdate

router = APIRouter(prefix="/todos", tags=["todos"])


def _get_owned_todo(todo_id: int, user_id: int, db: Session) -> Todo:
    """Fetch a todo and verify it belongs to the current user."""
    todo = db.query(Todo).filter(Todo.id == todo_id, Todo.user_id == user_id).first()
    if not todo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Todo not found")
    return todo


@router.get("", response_model=list[TodoOut])
def list_todos(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Todo)
        .filter(Todo.user_id == current_user.id)
        .order_by(Todo.is_done.asc(), Todo.due_date.asc().nulls_last(), Todo.created_at.desc())
        .all()
    )


@router.post("", response_model=TodoOut, status_code=status.HTTP_201_CREATED)
def create_todo(
    data: TodoCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    todo = Todo(
        user_id=current_user.id,
        title=data.title.strip(),
        description=data.description.strip() if data.description else None,
        due_date=data.due_date,
    )
    db.add(todo)
    db.commit()
    db.refresh(todo)
    return todo


@router.patch("/{todo_id}", response_model=TodoOut)
def update_todo(
    todo_id: int,
    data: TodoUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    todo = _get_owned_todo(todo_id, current_user.id, db)

    fields = data.model_fields_set
    if "title" in fields and data.title is not None:
        todo.title = data.title.strip()
    if "description" in fields:
        todo.description = data.description.strip() if data.description else None
    if "is_done" in fields and data.is_done is not None:
        todo.is_done = data.is_done
    if "due_date" in fields:
        todo.due_date = data.due_date

    db.commit()
    db.refresh(todo)
    return todo


@router.delete("/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(
    todo_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    todo = _get_owned_todo(todo_id, current_user.id, db)
    db.delete(todo)
    db.commit()
