"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { getSymptomLogs, getSymptoms } from "@/services/dailyCheckins";
import { getCalendarDay, getCalendarMonth } from "@/services/calendar";
import styles from "./page.module.css";

const MOOD_OPTIONS = [
  { value: 1, emoji: "😞", label: "Very low" },
  { value: 2, emoji: "🙁", label: "Low" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 5, emoji: "😄", label: "Great" },
];

const ENERGY_LABELS = { 1: "Drained", 2: "Steady", 3: "Energized" };
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(value) {
  return String(value).padStart(2, "0");
}

function dateKey(year, monthIndex, day) {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function todayString() {
  const now = new Date();
  return dateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function longDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? "");
  if (!match) return "";
  const hours = Number(match[1]);
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${match[2]} ${suffix}`;
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Please try again.";
}

async function fetchMonth(year, monthIndex) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const from = dateKey(year, monthIndex, 1);
  const to = dateKey(year, monthIndex, lastDay);
  const response = await fetch(`/api/daily-checkins?from=${from}&to=${to}`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok || !Array.isArray(result?.data)) {
    throw new Error("The server response was invalid.");
  }
  return Object.fromEntries(
    result.data.map((item) => [item.checkin_date, item])
  );
}

async function loadSymptomNames() {
  const symptoms = await getSymptoms();
  return new Map(symptoms.map((symptom) => [symptom.id, symptom.name]));
}


function StepItem({ step, isFuture, isToday }) {
  const meta = [formatTime(step.time), step.category]
    .filter(Boolean)
    .join(" · ");

  let label = "Not done";
  let tagClass = styles.statusPending;

  if (step.status === "done") {
    label = "Done";
    tagClass = styles.statusDone;
  } else if (step.status === "skipped") {
    label = "Skipped";
  } else if (isFuture) {
    label = "Planned";
  } else if (isToday) {
    label = "To do";
  }

  return (
    <li className={styles.stepItem}>
      <div className={styles.stepText}>
        <span className={styles.stepTitle}>
          {step.title}
          {step.is_essential ? (
            <span className={styles.essentialBadge}>Essential</span>
          ) : null}
        </span>
        {meta ? <span className={styles.stepMeta}>{meta}</span> : null}
      </div>
      <span className={`${styles.statusTag} ${tagClass}`}>{label}</span>
    </li>
  );
}

export default function CalendarPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id;
  const [today, setToday] = useState("");
  const [view, setView] = useState(null);
  const [checkins, setCheckins] = useState({});
  const [progress, setProgress] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedDate, setSelectedDate] = useState(null);
  const [detail, setDetail] = useState({ status: "idle" });
  const requestRef = useRef(0);
  const openerRef = useRef(null);
  const closeRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      const now = todayString();
      setToday(now);
      setView({
        year: Number(now.slice(0, 4)),
        month: Number(now.slice(5, 7)) - 1,
      });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (isAuthLoading || !view) return;
    if (!userId) {
      router.replace("/signin");
      return;
    }

    let active = true;

    async function loadMonth() {
      setIsLoading(true);
      setLoadError("");

      try {
        const [map, days] = await Promise.all([
          fetchMonth(view.year, view.month),
          getCalendarMonth(`${view.year}-${pad(view.month + 1)}`),
        ]);
        if (active) {
          setCheckins(map);
          setProgress(Object.fromEntries(days.map((item) => [item.date, item])));
        }
      } catch (error) {
        if (active) {
          setCheckins({});
          setProgress({});
          setLoadError(
            `Your calendar couldn’t be loaded. ${getErrorMessage(error)}`
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadMonth();

    return () => {
      active = false;
    };
  }, [view, isAuthLoading, userId, router, loadAttempt]);

  useEffect(() => {
    if (!selectedDate) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedDate]);

  function changeMonth(delta) {
    setView((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  function goToToday() {
    if (!today) return;
    setView({
      year: Number(today.slice(0, 4)),
      month: Number(today.slice(5, 7)) - 1,
    });
  }

  async function openDay(date, button) {
    openerRef.current = button;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setSelectedDate(date);
    setDetail({ status: "loading" });

    const checkin = checkins[date] ?? null;

    try {
      const [dayData, logs, symptomNames] = await Promise.all([
        getCalendarDay(date),
        checkin ? getSymptomLogs(checkin.id) : Promise.resolve([]),
        loadSymptomNames(),
      ]);
      if (requestRef.current !== requestId) return;
      setDetail({
        status: "ready",
        steps: dayData.steps,
        tasksTotal: dayData.tasks_total,
        tasksDone: dayData.tasks_done,
        symptoms: logs.map(
          (log) => symptomNames.get(log.symptom_id) ?? "Symptom"
        ),
      });
    } catch {
      if (requestRef.current === requestId) setDetail({ status: "error" });
    }
  }

  function closeDay() {
    requestRef.current += 1;
    setSelectedDate(null);
    setDetail({ status: "idle" });
    openerRef.current?.focus();
  }

  function handleDialogKeyDown(event) {
    if (event.key === "Escape") {
      event.stopPropagation();
      closeDay();
      return;
    }

    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = dialogRef.current.querySelectorAll("button, a[href]");
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const year = view?.year;
  const month = view?.month;
  const firstWeekday = view ? new Date(year, month, 1).getDay() : 0;
  const daysInMonth = view ? new Date(year, month + 1, 0).getDate() : 0;

  const selectedCheckin = selectedDate ? checkins[selectedDate] ?? null : null;
  const selectedMood = MOOD_OPTIONS.find(
    (option) => option.value === selectedCheckin?.mood_level
  );
  const selectedEnergy = ENERGY_LABELS[selectedCheckin?.energy_level];
  const selectedTags = selectedCheckin?.mood_tags ?? [];
  const selectedNote = selectedCheckin?.notes?.trim() ?? "";
  const isReady = detail.status === "ready";
  const isFutureDay = selectedDate ? selectedDate > today : false;
  const isTodayDay = selectedDate === today;
  const selectedPercent =
    isReady && detail.tasksTotal > 0
      ? Math.round((detail.tasksDone / detail.tasksTotal) * 100)
      : 0;
  const nothingLogged =
    isReady &&
    !selectedMood &&
    !selectedEnergy &&
    selectedTags.length === 0 &&
    !selectedNote &&
    detail.symptoms.length === 0 &&
    detail.steps.length === 0;

  return (
    <main className={styles.main} id="main-content">
      <div className={styles.content}>
        <header className={styles.pageIntro}>
          <h1 className={styles.heading}>Look back and plan ahead</h1>
        </header>

        <section className={styles.card} aria-label="Month calendar">
          <div className={styles.monthHeader}>
            <button
              aria-label="Previous month"
              className={styles.navButton}
              disabled={!view}
              onClick={() => changeMonth(-1)}
              type="button"
            >
              ‹
            </button>
            <div className={styles.monthCenter}>
              <h2 className={styles.monthTitle}>
                {view ? `${MONTH_NAMES[month]} ${year}` : "Loading…"}
              </h2>
              <button
                className={styles.todayButton}
                disabled={!view}
                onClick={goToToday}
                type="button"
              >
                Today
              </button>
            </div>
            <button
              aria-label="Next month"
              className={styles.navButton}
              disabled={!view}
              onClick={() => changeMonth(1)}
              type="button"
            >
              ›
            </button>
          </div>

          <div className={styles.calendarBody}>
            {loadError ? (
              <div className={styles.errorNotice} role="alert">
                <span>{loadError}</span>
                <button
                  className={styles.retryButton}
                  onClick={() => setLoadAttempt((current) => current + 1)}
                  type="button"
                >
                  Try again
                </button>
              </div>
            ) : null}

            <div className={styles.weekdays} aria-hidden="true">
              {WEEKDAYS.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </div>

            <div
              className={styles.grid}
              aria-busy={isLoading}
            >
              {Array.from({ length: firstWeekday }, (_, index) => (
                <span key={`blank-${index}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const key = dateKey(year, month, day);
                const checkin = checkins[key];
                const mood = MOOD_OPTIONS.find(
                  (option) => option.value === checkin?.mood_level
                );

                const total = progress[key]?.tasks_total ?? 0;
                const done = progress[key]?.tasks_done ?? 0;
                const percent = total > 0 ? Math.round((done / total) * 100) : 0;
                const className = [
                  styles.day,
                  key === today ? styles.dayToday : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button
                    aria-label={`${longDate(key)}, ${mood ? `mood ${mood.label}` : "no mood logged"
                      }${total > 0 ? `, ${done} of ${total} steps done` : ""}`}
                    className={className}

                    key={key}
                    onClick={(event) => openDay(key, event.currentTarget)}
                    type="button"
                  >
                    <span className={styles.dayNumber}>{day}</span>
                    {mood ? (
                      <span aria-hidden="true" className={styles.dayFace}>
                        {mood.emoji}
                      </span>
                    ) : checkin ? (
                      <span aria-hidden="true" className={styles.dayMark} />
                    ) : (
                      <span aria-hidden="true" className={styles.dayEmpty}>
                        ·
                      </span>
                    )}
                    {total > 0 ? (
                      <span aria-hidden="true" className={styles.dayBar}>
                        <span
                          className={styles.dayBarFill}
                          style={{ width: `${percent}%` }}
                        />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {selectedDate ? (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDay();
          }}
        >
          <div
            aria-labelledby="day-summary-title"
            aria-modal="true"
            className={styles.dialog}
            onKeyDown={handleDialogKeyDown}
            ref={dialogRef}
            role="dialog"
          >
            <div className={styles.dialogHeader}>
              <div>
                <p className={styles.dialogEyebrow}>Day summary</p>
                <h2 className={styles.dialogTitle} id="day-summary-title">
                  {longDate(selectedDate)}
                </h2>
              </div>
              <button
                aria-label="Close"
                className={styles.closeButton}
                onClick={closeDay}
                ref={closeRef}
                type="button"
              >
                ×
              </button>
            </div>

            <div className={styles.dialogBody}>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Mood</span>
                <span className={styles.summaryValue}>
                  {selectedMood
                    ? `${selectedMood.emoji} ${selectedMood.label}`
                    : "Not logged"}
                </span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Energy</span>
                <span className={styles.summaryValue}>
                  {selectedEnergy ?? "Not set"}
                </span>
              </div>

              {isReady && detail.steps.length > 0 ? (
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Steps</span>
                  <span className={styles.summaryValue}>
                    {isFutureDay
                      ? `${detail.tasksTotal} planned`
                      : `${detail.tasksDone} of ${detail.tasksTotal} done`}
                  </span>
                </div>
              ) : null}

              {selectedTags.length > 0 ? (
                <div className={styles.block}>
                  <p className={styles.summaryLabel}>Mood tags</p>
                  <div className={styles.chips}>
                    {selectedTags.map((tag) => (
                      <span className={styles.chip} key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {detail.status === "loading" ? (
                <p className={styles.muted} role="status">
                  Loading the rest of this day…
                </p>
              ) : null}

              {detail.status === "error" ? (
                <p className={styles.errorText} role="alert">
                  Symptoms and steps couldn’t be loaded for this day.
                </p>
              ) : null}

              {isReady ? (
                <>
                  <div className={styles.block}>
                    <p className={styles.summaryLabel}>Symptoms</p>
                    {detail.symptoms.length > 0 ? (
                      <div className={styles.chips}>
                        {detail.symptoms.map((name) => (
                          <span className={styles.chip} key={name}>
                            {name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className={styles.muted}>None logged</p>
                    )}
                  </div>

                  {selectedNote ? (
                    <div className={styles.block}>
                      <p className={styles.summaryLabel}>Note</p>
                      <p className={styles.note}>{selectedNote}</p>
                    </div>
                  ) : null}

                  {detail.steps.length > 0 ? (
                    <div className={styles.block}>
                      <p className={styles.summaryLabel}>
                        {isFutureDay ? "Planned steps" : "Steps"}
                      </p>
                      <div className={styles.progressTrack}>
                        <div
                          className={styles.progressFill}
                          style={{ width: `${selectedPercent}%` }}
                        />
                      </div>
                      <ul className={styles.stepList}>
                        {detail.steps.map((step) => (
                          <StepItem
                            isFuture={isFutureDay}
                            isToday={isTodayDay}
                            key={step.id}
                            step={step}
                          />
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {nothingLogged ? (
                    <p className={styles.muted}>
                      Nothing was planned or logged on this day.
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>

            {selectedDate === today ? (
              <div className={styles.dialogFooter}>
                <Link className={styles.linkButton} href="/daily-checkin">
                  Open today’s check-in
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </main>
  );
}