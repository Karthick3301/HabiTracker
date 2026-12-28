from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.database import Base, engine
from app.routers import auth, dashboard, friends, habits, todos

# Create database tables if they do not exist yet
Base.metadata.create_all(bind=engine)

app = FastAPI(title="HabiTracker API", version="0.4.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(habits.router)
app.include_router(todos.router)
app.include_router(dashboard.router)
app.include_router(friends.router)


@app.get("/health")
def health_check():
    return {"status": "ok"}
