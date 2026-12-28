import { useEffect, useState } from "react";
import { apiFetch } from "../api";

function getYesterdayIST() {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(yesterday);
}

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [isShared, setIsShared] = useState(false);

  // Edit form state
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    frequency: "daily",
    is_shared: false,
  });

  async function loadHabits() {
    try {
      const data = await apiFetch("/habits");
      setHabits(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHabits();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    try {
      const created = await apiFetch("/habits", {
        method: "POST",
        body: JSON.stringify({
          title,
          description: description || null,
          frequency,
          is_shared: isShared,
        }),
      });
      setHabits([created, ...habits]);
      setTitle("");
      setDescription("");
      setFrequency("daily");
      setIsShared(false);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleComplete(habit, targetDate = null) {
    setError("");
    const isCompleted = targetDate ? habit.completed_yesterday : habit.completed_today;
    try {
      let updated;
      if (isCompleted) {
        const query = targetDate ? `?date=${targetDate}` : "";
        updated = await apiFetch(`/habits/${habit.id}/complete${query}`, {
          method: "DELETE",
        });
      } else {
        updated = await apiFetch(`/habits/${habit.id}/complete`, {
          method: "POST",
          body: JSON.stringify(targetDate ? { date: targetDate } : {}),
        });
      }
      setHabits(habits.map((h) => (h.id === habit.id ? updated : h)));
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(habit) {
    setEditingId(habit.id);
    setEditForm({
      title: habit.title,
      description: habit.description || "",
      frequency: habit.frequency,
      is_shared: habit.is_shared,
    });
  }

  async function handleSaveEdit(habitId) {
    setError("");
    try {
      const updated = await apiFetch(`/habits/${habitId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: editForm.title,
          description: editForm.description || null,
          frequency: editForm.frequency,
          is_shared: editForm.is_shared,
        }),
      });
      setHabits(habits.map((h) => (h.id === habitId ? updated : h)));
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(habitId) {
    setError("");
    try {
      await apiFetch(`/habits/${habitId}`, { method: "DELETE" });
      setHabits(habits.filter((h) => h.id !== habitId));
    } catch (err) {
      setError(err.message);
    }
  }

  const yesterdayIST = getYesterdayIST();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Habits</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Build daily, weekly, or monthly habits. Mark completions for today or yesterday.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</div>
      )}

      {/* Add Habit Form */}
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Add New Habit</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Habit title (e.g. Read 20 mins)"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isShared}
              onChange={(e) => setIsShared(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Share with friends (private by default)
          </label>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Add Habit
          </button>
        </div>
      </form>

      {/* Habits List */}
      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading habits...</p>
      ) : habits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          No habits yet. Add your first habit above!
        </div>
      ) : (
        <div className="space-y-3">
          {habits.map((habit) => (
            <div
              key={habit.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              {editingId === habit.id ? (
                <div className="space-y-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <select
                      value={editForm.frequency}
                      onChange={(e) =>
                        setEditForm({ ...editForm, frequency: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm({ ...editForm, description: e.target.value })
                    }
                    placeholder="Optional description"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={editForm.is_shared}
                        onChange={(e) =>
                          setEditForm({ ...editForm, is_shared: e.target.checked })
                        }
                      />
                      Share with friends
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveEdit(habit.id)}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words font-semibold text-slate-900 dark:text-white">{habit.title}</h3>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium capitalize text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {habit.frequency}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          habit.is_shared
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {habit.is_shared ? "Shared" : "Private"}
                      </span>
                    </div>
                    {habit.description && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{habit.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>🔥 Current: <strong className="text-slate-800 dark:text-slate-200">{habit.current_streak}</strong></span>
                      <span>🏆 Longest: <strong className="text-slate-800 dark:text-slate-200">{habit.longest_streak}</strong></span>
                      <span>📊 30d: <strong className="text-slate-800 dark:text-slate-200">{habit.completion_rate_30d}%</strong></span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleToggleComplete(habit)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        habit.completed_today
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : "border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      {habit.completed_today ? "Done Today ✓" : "Mark Today"}
                    </button>
                    <button
                      onClick={() => handleToggleComplete(habit, yesterdayIST)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        habit.completed_yesterday
                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-200"
                          : "border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      }`}
                    >
                      {habit.completed_yesterday ? "Yesterday ✓" : "Yesterday"}
                    </button>
                    <button
                      onClick={() => startEdit(habit)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(habit.id)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
