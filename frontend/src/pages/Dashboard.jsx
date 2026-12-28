import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    try {
      const res = await apiFetch("/dashboard");
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleToggleHabit(habit) {
    setError("");
    try {
      if (habit.completed_today) {
        await apiFetch(`/habits/${habit.id}/complete`, { method: "DELETE" });
      } else {
        await apiFetch(`/habits/${habit.id}/complete`, {
          method: "POST",
          body: JSON.stringify({}),
        });
      }
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleTodo(todo) {
    setError("");
    try {
      await apiFetch(`/todos/${todo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_done: !todo.is_done }),
      });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <p className="mx-auto max-w-4xl text-sm text-slate-500 dark:text-slate-400">Loading dashboard...</p>;
  }

  if (!data) {
    return <p className="mx-auto max-w-4xl text-sm text-red-600">{error || "Failed to load dashboard."}</p>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Today&apos;s Dashboard</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {data.today} (Asia/Kolkata)
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Habits Today</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {data.habits_completed_today} / {data.habits_total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Best Current Streak</p>
          <p className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {data.best_current_streak}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Todos</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {data.todos_pending}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Due Today</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {data.todos_due_today}
          </p>
        </div>
      </div>

      {/* Two-column Today Checklist */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Today's Habits */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Habits</h2>
            <Link to="/habits" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Manage →
            </Link>
          </div>

          {data.habits.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No habits yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.habits.map((habit) => (
                <li
                  key={habit.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{habit.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {habit.frequency} · 🔥 {habit.current_streak} streak · {habit.completion_rate_30d}% (30d)
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggleHabit(habit)}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      habit.completed_today
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    {habit.completed_today ? "Done ✓" : "Mark"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Pending Todos */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Pending Todos</h2>
            <Link to="/todos" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Manage →
            </Link>
          </div>

          {data.todos.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">All caught up! No pending todos.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.todos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex items-start gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={todo.is_done}
                    onChange={() => handleToggleTodo(todo)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{todo.title}</p>
                    {todo.due_date && (
                      <p
                        className={`text-xs ${
                          todo.due_date === data.today
                            ? "font-semibold text-amber-600 dark:text-amber-400"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        Due {todo.due_date}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
