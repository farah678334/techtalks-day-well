"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import Button from "../../components/Button";
import Input from "../../components/Input";
import styles from "./page.module.css";

const MAX_NAME_LENGTH = 100;

// Today as YYYY-MM-DD in the user's own time zone
function todayString() {
  return new Date().toLocaleDateString("en-CA");
}

// Calls our API and returns the "data" part, or throws the API's error message
async function api(url, options) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(json.error || "Something went wrong");
    error.status = res.status;
    throw error;
  }
  return json.data;
}

function sortByName(list) {
  return [...list].sort((a, b) => a.habit_name.localeCompare(b.habit_name));
}

export default function HabitsPage() {
  // Empty until the browser has loaded, so the page never reads the clock
  // while it is being prepared on the server
  const [date, setDate] = useState("");
  const [habits, setHabits] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);

  // Set today's date once, in the browser
  useEffect(() => {
    setDate(todayString());
  }, []);

  // Load the habits of the chosen day
  useEffect(() => {
    if (!date) return;
    let cancelled = false;

    api(`/api/habit-logs?date=${date}`)
      .then((data) => {
        if (cancelled) return;
        setHabits(data);
        setError("");
        setNeedsLogin(false);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e.status === 401) setNeedsLogin(true);
        else setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [date]);

  function handleError(e) {
    if (e.status === 401) setNeedsLogin(true);
    else setError(e.message);
  }

  function changeDate(event) {
    const value = event.target.value;
    if (!value) return;
    setLoading(true);
    setDate(value);
  }

  async function addHabit(event) {
    event.preventDefault();
    const habit_name = name.trim();

    if (!date) return;
    if (!habit_name) {
      setError("Please type a habit name");
      return;
    }
    if (habit_name.length > MAX_NAME_LENGTH) {
      setError(`Habit name is too long (${MAX_NAME_LENGTH} characters max)`);
      return;
    }

    setAdding(true);
    setError("");
    try {
      const row = await api("/api/habit-logs", {
        method: "POST",
        body: JSON.stringify({ habit_name, habit_date: date, is_completed: false }),
      });
      // The API updates the row if the habit already exists for this day
      setHabits((current) =>
        sortByName([...current.filter((h) => h.id !== row.id), row])
      );
      setName("");
    } catch (e) {
      handleError(e);
    } finally {
      setAdding(false);
    }
  }

  async function toggleHabit(habit) {
    const next = !habit.is_completed;
    setError("");
    // Show the change straight away, then undo it if the API refuses
    setHabits((current) =>
      current.map((h) => (h.id === habit.id ? { ...h, is_completed: next } : h))
    );
    try {
      await api(`/api/habit-logs/${habit.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_completed: next }),
      });
    } catch (e) {
      setHabits((current) =>
        current.map((h) =>
          h.id === habit.id ? { ...h, is_completed: habit.is_completed } : h
        )
      );
      handleError(e);
    }
  }

  async function removeHabit(habit) {
    setError("");
    try {
      await api(`/api/habit-logs/${habit.id}`, { method: "DELETE" });
      setHabits((current) => current.filter((h) => h.id !== habit.id));
    } catch (e) {
      handleError(e);
    }
  }

  const doneCount = habits.filter((h) => h.is_completed).length;

  if (needsLogin) {
    return (
      <main className={styles.page}>
        <h1 className={styles.title}>Habits</h1>
        <div className={styles.card}>
          <p>
            Please <Link href="/signin" className={styles.link}>sign in</Link> to
            see your habits.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Habits</h1>
      <p className={styles.subtitle}>Tick off the habits you kept today.</p>

      <div className={styles.card}>
        <Input
          label="Day"
          name="habit-date"
          type="date"
          value={date}
          onChange={changeDate}
        />
      </div>

      <form className={`${styles.card} ${styles.addRow}`} onSubmit={addHabit}>
        <div className={styles.grow}>
          <Input
            label="Add a habit"
            name="habit-name"
            placeholder="For example: Morning walk"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={adding || !date}>
          {adding ? "Adding..." : "Add"}
        </Button>
      </form>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className={styles.muted}>Loading your habits...</p>
      ) : habits.length === 0 ? (
        <p className={styles.muted}>
          No habits for this day yet. Add your first one above.
        </p>
      ) : (
        <>
          <p className={styles.progress}>
            {doneCount} of {habits.length} done
          </p>
          <ul className={styles.list}>
            {habits.map((habit) => (
              <li key={habit.id} className={styles.item}>
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={habit.is_completed}
                    onChange={() => toggleHabit(habit)}
                  />
                  <span className={habit.is_completed ? styles.done : ""}>
                    {habit.habit_name}
                  </span>
                </label>
                <button
                  type="button"
                  className={styles.remove}
                  onClick={() => removeHabit(habit)}
                  aria-label={`Remove ${habit.habit_name}`}
                >
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}