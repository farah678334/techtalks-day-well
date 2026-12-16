"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getInstructions } from "@/services/instructions";
import styles from "./page.module.css";

function getTodayString() {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getWeekday(dateText) {
  const [year, month, day] = dateText.split("-").map(Number);
  return new Date(year, month - 1, day).getDay();
}

function isForToday(task, today) {
  if (task.scheduledDate) {
    return task.scheduledDate === today;
  }

  return Array.isArray(task.repeatDays) &&
    task.repeatDays.includes(getWeekday(today));
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return time;
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    async function loadReminders() {
      setLoading(true);
      setError("");

      try {
        const instructions = await getInstructions();
        const today = getTodayString();

        const todaysReminders = instructions
          .filter((task) => task.type === "schedule")
          .map((task) => ({
            ...task,
            time: String(task.time ?? "").trim().slice(0, 5),
          }))
          .filter((task) => task.time && isForToday(task, today))
          .sort((a, b) => a.time.localeCompare(b.time));

        if (isActive) {
          setReminders(todaysReminders);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError?.message || "Couldn't load your reminders. Please try again."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    loadReminders();

    return () => {
      isActive = false;
    };
  }, [retryCount]);

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>DAYWELL</p>
          <h1>Reminders</h1>
          <p>Your tasks for today, in time order.</p>
        </header>

        <section className={styles.panel} >
          

          {loading && (
            <p className={styles.message} role="status">
              Loading reminders...
            </p>
          )}

          {!loading && error && (
            <div className={styles.error} role="alert">
              <p>{error}</p>
              <button
                type="button"
                className={styles.retryButton}
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && reminders.length === 0 && (
            <div className={styles.emptyState}>
  <p>No reminders yet. Add a task with a time on your dashboard.</p>

  <Link href="/dashboard" className={styles.dashboardButton}>
    Go to Dashboard
  </Link>
</div>
          )}

          {!loading && !error && reminders.length > 0 && (
            <ul className={styles.reminderList}>
              {reminders.map((reminder) => (
                <li className={styles.reminderItem} key={reminder.id}>
                  <div className={styles.reminderDetails}>
                    <h3>{reminder.title}</h3>
                    <span className={styles.category}>
                      {reminder.category || "Personal"}
                    </span>
                  </div>
                   <time
                    className={styles.time}
                    dateTime={reminder.time}
                  >
                    {formatTime(reminder.time)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}