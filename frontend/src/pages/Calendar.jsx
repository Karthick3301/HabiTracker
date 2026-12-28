import { useEffect, useState } from "react";
import { apiFetch } from "../api";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function getTodayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export default function Calendar() {
  const todayStr = getTodayIST();
  const [todayYear, todayMonth] = todayStr.split("-").map(Number);

  const [year, setYear] = useState(todayYear);
  const [month, setMonth] = useState(todayMonth);
  const [calendarData, setCalendarData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCalendar() {
      setLoading(true);
      setError("");
      try {
        const res = await apiFetch(`/habits/calendar?year=${year}&month=${month}`);
        setCalendarData(res);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadCalendar();
  }, [year, month]);

  function changeMonth(delta) {
    let nextMonth = month + delta;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setYear(nextYear);
    setMonth(nextMonth);
  }

  // Build Monday-first grid cells
  const daysInMonth = new Date(year, month, 0).getDate();
  const jsDayOfFirst = new Date(year, month - 1, 1).getDay(); // 0=Sun..6=Sat
  const leadingBlanks = (jsDayOfFirst + 6) % 7; // Convert to 0=Mon..6=Sun

  const dayMap = new Map();
  if (calendarData) {
    for (const d of calendarData.days) {
      dayMap.set(d.date, d.habit_ids);
    }
  }

  const habitMap = new Map();
  if (calendarData) {
    for (const h of calendarData.habits) {
      habitMap.set(h.id, h);
    }
  }

  const selectedHabitIds = dayMap.get(selectedDate) || [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Calendar</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Weeks start on Monday. Click any day to see completed habits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => changeMonth(-1)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            ← Prev
          </button>
          <span className="min-w-[140px] text-center text-sm font-semibold text-slate-900 dark:text-white">
            {MONTH_NAMES[month - 1]} {year}
          </span>
          <button
            onClick={() => changeMonth(1)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Next →
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-2">
              {day}
            </div>
          ))}
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading calendar...
          </p>
        ) : (
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: leadingBlanks }).map((_, idx) => (
              <div key={`blank-${idx}`} className="h-16 rounded-lg sm:h-20" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
              const count = (dayMap.get(dateStr) || []).length;
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;

              return (
                <button
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`flex h-14 flex-col items-center justify-between rounded-lg border p-1 text-left transition sm:h-20 sm:p-2 ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/60"
                      : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <span
                    className={`self-start rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                      isToday
                        ? "bg-indigo-600 text-white"
                        : "text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {dayNum}
                  </span>

                  {count > 0 && (
                    <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 sm:px-2 sm:text-[11px]">
                      {count} ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Day Details */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Completed on {selectedDate}
        </h2>
        {selectedHabitIds.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            No habits completed on this day.
          </p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {selectedHabitIds.map((id) => {
              const h = habitMap.get(id);
              return (
                <li
                  key={id}
                  className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                >
                  ✓ {h ? h.title : `Habit #${id}`}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
