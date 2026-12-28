import { Link, NavLink } from "react-router-dom";

export default function Navbar({ user, onLogout, darkMode, onToggleDark }) {
  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    }`;

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <Link to="/" className="text-lg font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
            HabiTracker
          </Link>
          {user && (
            <nav className="flex flex-wrap items-center gap-1">
              <NavLink to="/" end className={linkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/habits" className={linkClass}>
                Habits
              </NavLink>
              <NavLink to="/calendar" className={linkClass}>
                Calendar
              </NavLink>
              <NavLink to="/todos" className={linkClass}>
                Todos
              </NavLink>
              <NavLink to="/friends" className={linkClass}>
                Friends
              </NavLink>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onToggleDark}
            aria-label="Toggle dark mode"
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>

          {user ? (
            <>
              <span className="hidden text-sm text-slate-600 dark:text-slate-300 sm:inline">
                <strong className="text-slate-900 dark:text-white">@{user.username}</strong>
              </span>
              <button
                onClick={onLogout}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 text-sm font-medium">
              <Link to="/login" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-700"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
