import { useEffect, useState } from "react";
import { apiFetch } from "../api";

export default function Friends() {
  const [overview, setOverview] = useState({
    friends: [],
    incoming_requests: [],
    outgoing_requests: [],
  });
  const [leaderboard, setLeaderboard] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [usernameInput, setUsernameInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAll() {
    try {
      const [friendsData, lbData] = await Promise.all([
        apiFetch("/friends"),
        apiFetch("/friends/leaderboard"),
      ]);
      setOverview(friendsData);
      setLeaderboard(lbData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSendRequest(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      await apiFetch("/friends/request", {
        method: "POST",
        body: JSON.stringify({ username: usernameInput }),
      });
      setSuccess(`Friend request sent to @${usernameInput.trim().toLowerCase()}`);
      setUsernameInput("");
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAccept(friendshipId) {
    setError("");
    setSuccess("");
    try {
      await apiFetch(`/friends/${friendshipId}/accept`, { method: "POST" });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemoveOrReject(friendshipId, username) {
    setError("");
    setSuccess("");
    try {
      await apiFetch(`/friends/${friendshipId}`, { method: "DELETE" });
      if (selectedFriend?.username === username) {
        setSelectedFriend(null);
      }
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleViewFriendHabits(username) {
    setError("");
    try {
      const data = await apiFetch(`/friends/${username}/habits`);
      setSelectedFriend(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Friends &amp; Leaderboard
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Connect with friends by username and compare your highest shared daily habit streak.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          {success}
        </div>
      )}

      {/* Send Request Form */}
      <form
        onSubmit={handleSendRequest}
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row"
      >
        <input
          type="text"
          required
          value={usernameInput}
          onChange={(e) => setUsernameInput(e.target.value)}
          placeholder="Enter friend's username (e.g. alice)"
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Send Request
        </button>
      </form>

      {/* Leaderboard */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Leaderboard (Shared Daily Habits)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ranked by highest current streak among shared daily habits.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading leaderboard...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3">Rank</th>
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Top Shared Daily Habit</th>
                  <th className="py-2 text-right">Current Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {leaderboard.map((entry) => (
                  <tr
                    key={entry.username}
                    className={entry.is_me ? "bg-indigo-50/50 dark:bg-indigo-950/30" : ""}
                  >
                    <td className="py-2.5 pr-3 font-bold text-slate-700 dark:text-slate-200">
                      #{entry.rank}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                      @{entry.username}{" "}
                      {entry.is_me && (
                        <span className="ml-1 rounded-full bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-400">
                      {entry.best_habit_title || "No shared daily habits"}
                    </td>
                    <td className="whitespace-nowrap py-2.5 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                      🔥 {entry.highest_current_streak}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Requests & Friends */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Pending Requests */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Friend Requests
          </h2>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Incoming ({overview.incoming_requests.length})
            </h3>
            {overview.incoming_requests.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">No incoming requests.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {overview.incoming_requests.map((req) => (
                  <li
                    key={req.friendship_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800"
                  >
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      @{req.username}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAccept(req.friendship_id)}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleRemoveOrReject(req.friendship_id, req.username)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Reject
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Outgoing ({overview.outgoing_requests.length})
            </h3>
            {overview.outgoing_requests.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">No outgoing requests.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {overview.outgoing_requests.map((req) => (
                  <li
                    key={req.friendship_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800"
                  >
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                      @{req.username} (pending)
                    </span>
                    <button
                      onClick={() => handleRemoveOrReject(req.friendship_id, req.username)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                      Cancel
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Accepted Friends */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Friends ({overview.friends.length})
          </h2>

          {overview.friends.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              No friends yet. Send a request above!
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {overview.friends.map((f) => (
                <li
                  key={f.friendship_id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800"
                >
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    @{f.username}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleViewFriendHabits(f.username)}
                      className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
                    >
                      Shared Habits
                    </button>
                    <button
                      onClick={() => handleRemoveOrReject(f.friendship_id, f.username)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Selected Friend's Shared Habits */}
      {selectedFriend && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              @{selectedFriend.username}&apos;s Shared Habits
            </h2>
            <button
              onClick={() => setSelectedFriend(null)}
              className="text-xs text-slate-500 hover:underline dark:text-slate-400"
            >
              Close
            </button>
          </div>
          {selectedFriend.shared_habits.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              @{selectedFriend.username} has not shared any habits yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {selectedFriend.shared_habits.map((h) => (
                <div
                  key={h.id}
                  className="rounded-lg border border-slate-100 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-900 dark:text-white">{h.title}</span>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs capitalize text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {h.frequency}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    🔥 Current: {h.current_streak} · 🏆 Longest: {h.longest_streak} · 📊 30d: {h.completion_rate_30d}%
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
