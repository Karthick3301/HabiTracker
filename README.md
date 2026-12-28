# HabiTracker

A full-stack **Habit Tracker + Todo** web application built with **FastAPI**, **SQLAlchemy**, **React (Vite)**, and **Tailwind CSS**. Uses **SQLite** for local development and **PostgreSQL** in production via `DATABASE_URL`.

---

## Features

- **Authentication:** Register, login, and logout with `bcrypt` password hashing and JWT (`PyJWT`) bearer tokens.
- **Habits:** Create, edit, and delete `daily`, `weekly`, or `monthly` habits. Mark or undo completions for **today or yesterday** (`Asia/Kolkata` timezone). One completion per habit per day.
- **Streak Analytics:** Current streak, longest streak, and 30-day completion percentage. Unfinished current periods do not break an active streak until the period ends. Weeks start on **Monday**.
- **Todos:** Create, edit, delete, and mark private to-do items as done, with optional due dates.
- **Dashboard & Calendar:** Today's summary dashboard, Monday-start monthly calendar view, dark mode toggle, and mobile-friendly layout.
- **Friends & Leaderboard:** Send, accept, reject, cancel, and remove friend requests by username. View friends' **shared** habits (private habits and all todos stay hidden). Compete on a leaderboard ranked by each user's highest current streak among shared daily habits.

---

## Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy 2.0, PyJWT, bcrypt, Pytest
- **Database:** SQLite (local) / PostgreSQL (production via `DATABASE_URL`)
- **Frontend:** React 19, Vite, React Router, Tailwind CSS v4

---

## Folder Structure

```text
HabiTracker/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── auth.py
│   │   ├── utils.py          # Asia/Kolkata date & period helpers
│   │   ├── streaks.py        # Streak & 30-day completion calculations
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── habits.py
│   │       ├── todos.py
│   │       ├── dashboard.py
│   │       └── friends.py
│   └── tests/
│       └── test_streaks.py
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── api.js
        ├── components/Navbar.jsx
        └── pages/
            ├── Dashboard.jsx
            ├── Habits.jsx
            ├── Calendar.jsx
            ├── Todos.jsx
            ├── Friends.jsx
            ├── Login.jsx
            └── Register.jsx
```

---

## Local Setup

### 1. Environment Variables
Copy `.env.example` to `.env` in the project root (never commit `.env`):
```powershell
Copy-Item .env.example .env
```

### 2. Backend
```powershell
cd backend
python -m venv venv
.\venv\Scripts\pip.exe install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload
```
API docs are available at `http://127.0.0.1:8000/docs`.

### 3. Frontend
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173/`.

---

## Running Tests

```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -v
```

---

## Deployment Steps

### 1. Database (PostgreSQL)
Create a managed PostgreSQL database (e.g., on **Render**, **Railway**, **Neon**, or **Supabase**) and copy its connection string (`DATABASE_URL`).

### 2. Backend (Render / Railway)
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:**
  - `DATABASE_URL`: Your PostgreSQL connection string
  - `SECRET_KEY`: A long random string (e.g., `openssl rand -hex 32`)
  - `ACCESS_TOKEN_EXPIRE_MINUTES`: `10080` (7 days)
  - `CORS_ORIGINS`: Your deployed frontend URL (e.g., `https://habitracker.vercel.app`)

### 3. Frontend (Vercel / Netlify)
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL`: Your deployed backend URL (e.g., `https://habitracker-api.onrender.com`)
