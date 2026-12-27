import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { apiFetch, clearToken, getToken } from "./api";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";

function Home({ user }) {
  return (
    <div className="mx-auto mt-10 max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">
        Welcome, @{user.username}!
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        You are logged in with a verified JWT session. Habits and Todos will be
        added here in Stage 2.
      </p>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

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
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50">
        <Navbar user={user} onLogout={handleLogout} />
        <main className="px-4 py-6">
          <Routes>
            <Route
              path="/"
              element={user ? <Home user={user} /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/login"
              element={user ? <Navigate to="/" replace /> : <Login onAuthSuccess={setUser} />}
            />
            <Route
              path="/register"
              element={user ? <Navigate to="/" replace /> : <Register onAuthSuccess={setUser} />}
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
