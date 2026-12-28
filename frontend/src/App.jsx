import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { apiFetch, clearToken, getToken } from "./api";
import Navbar from "./components/Navbar";
import Calendar from "./pages/Calendar";
import Dashboard from "./pages/Dashboard";
import Friends from "./pages/Friends";
import Habits from "./pages/Habits";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Todos from "./pages/Todos";

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") === "dark");

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  useEffect(() => {
    async function loadUser() {
      if (!getToken()) {
        setCheckingAuth(false);
        return;
      }
      try {
        const me = await apiFetch("/auth/me");
        setUser(me);
      } catch {
        clearToken();
      } finally {
        setCheckingAuth(false);
      }
    }
    loadUser();
  }, []);

  function handleLogout() {
    clearToken();
    setUser(null);
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <Navbar
          user={user}
          onLogout={handleLogout}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
        />
        <main className="px-4 py-6">
          <Routes>
            <Route
              path="/"
              element={user ? <Dashboard /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/habits"
              element={user ? <Habits /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/calendar"
              element={user ? <Calendar /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/todos"
              element={user ? <Todos /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/friends"
              element={user ? <Friends /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/login"
              element={user ? <Navigate to="/" replace /> : <Login onAuthSuccess={setUser} />}
            />
            <Route
              path="/register"
              element={user ? <Navigate to="/" replace /> : <Register onAuthSuccess={setUser} />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
