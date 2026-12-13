"use client";

import { useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CloudSun,
  Leaf,
  LoaderCircle,
  Plus,
  Sun,
  X,
} from "lucide-react";
import useDashboard from "@/hooks/useDashboard";
import TaskEditorPanel from "@/components/dashboard/TaskEditorPanel";
import TaskRow from "@/components/dashboard/TaskRow";
import styles from "./page.module.css";

const ENERGY_LEVELS = [
  { value: 1, label: "Drained", Icon: CloudSun },
  { value: 2, label: "Steady", Icon: Leaf },
  { value: 3, label: "Energized", Icon: Sun },
];

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const TIME_GROUPS = ["Morning", "Afternoon", "Evening", "Anytime"];

function getTodayLabel() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

function subscribeToDateChange(callback) {
  const now = new Date();
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  );
  const timeout = window.setTimeout(callback, tomorrow.getTime() - now.getTime());
  return () => window.clearTimeout(timeout);
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function subscribeToGreetingChange(callback) {
  let timeout;

  function scheduleNextChange() {
    const now = new Date();
    const nextHour = now.getHours() < 12 ? 12 : now.getHours() < 18 ? 18 : 24;
    const nextChange = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      nextHour
    );
    timeout = window.setTimeout(() => {
      callback();
      scheduleNextChange();
    }, Math.max(1, nextChange.getTime() - now.getTime()));
  }

  scheduleNextChange();
  return () => window.clearTimeout(timeout);
}

function getTaskGroup(time) {
  if (!time) return "Anytime";

  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return "Anytime";

  const hour = Number(match[1]);
  if (hour < 12) return "Morning";
  if (hour < 18) return "Afternoon";
  return "Evening";
}

function formatTaskTime(time) {
  if (!time) return "Anytime";

  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return time;

  const hour = Number(match[1]);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${match[2]} ${suffix}`;
}

function formatWeekDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function formatWeekdayList(days) {
  const names = days.map((day) => WEEKDAY_NAMES[day]);
  if (names.length < 2) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function getOffDayScheduleMessage({ repeatDays, scheduledDate }) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  if (scheduledDate) {
    if (scheduledDate === today) return "";
    const formattedDate = new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date(`${scheduledDate}T12:00:00`));
    return `Your step has been scheduled for ${formattedDate}. It will appear in Today’s Steps on that date.`;
  }

  if (repeatDays.includes(now.getDay())) return "";
  return `Your step has been saved for ${formatWeekdayList(repeatDays)}. It will appear in Today’s Steps on those days.`;
}

function DashboardPage() {
  const {
    loading,
    error,
    actionError,
    clearActionError,
    firstName,
    energy,
    tasks,
    weekly,
    setEnergy,
    addTask,
    markDone,
    markSkipped,
    markPending,
    editTask,
    removeTask,
    reload,
  } = useDashboard();
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [panel, setPanel] = useState(null);
  const [scheduleNotice, setScheduleNotice] = useState("");
  const todayLabel = useSyncExternalStore(
    subscribeToDateChange,
    getTodayLabel,
    () => ""
  );
  const timeGreeting = useSyncExternalStore(
    subscribeToGreetingChange,
    getTimeGreeting,
    () => ""
  );

  const isLightDay = energy === 1;
  const hiddenTaskCount = tasks.filter((task) => !task.isEssential).length;
  const essentialTasks = tasks.filter((task) => task.isEssential);
  const allEssentialStepsDone =
    essentialTasks.length > 0 &&
    essentialTasks.every((task) => task.status === "done");
  const displayedTasks =
    isLightDay && !showAllTasks
      ? tasks.filter((task) => task.isEssential)
      : tasks;
  const completedTasks = displayedTasks.filter(
    (task) => task.status === "done"
  );
  const activeTasks = displayedTasks.filter(
    (task) => task.status === "pending" || task.status === "skipped"
  );
  const groups = TIME_GROUPS.map((name) => ({
    name,
    tasks: activeTasks.filter((task) => getTaskGroup(task.time) === name),
  })).filter((group) => group.tasks.length > 0);

  const doneCount = tasks.filter((task) => task.status === "done").length;
  const skippedCount = tasks.filter((task) => task.status === "skipped").length;
  const progressTotal = tasks.length - skippedCount;
  const progress = progressTotal
    ? Math.round((doneCount / progressTotal) * 100)
    : 0;

  function openAddPanel() {
    clearActionError();
    setScheduleNotice("");
    setPanel({ mode: "add" });
  }

  function openEditPanel(task) {
    clearActionError();
    setScheduleNotice("");
    setPanel({ mode: "edit", task });
  }

  async function savePanelTask(values) {
    const saved =
      panel?.mode === "edit"
        ? await editTask(panel.task.id, values)
        : await addTask(values);
    if (saved) {
      setScheduleNotice(getOffDayScheduleMessage(values));
    }
    return saved;
  }

  function confirmDelete(task) {
    if (window.confirm("Are you sure?")) {
      void removeTask(task.id);
    }
  }

  function handleEnergyChange(value) {
    setShowAllTasks(false);
    void setEnergy(value);
  }

  if (loading) {
    return (
      <main className={styles.dashboard}>
        <div className={styles.stateCard} role="status" aria-live="polite">
          <LoaderCircle className={styles.spinner} size={22} aria-hidden="true" />
          <span>Loading your dashboard…</span>
        </div>
        <p className={styles.disclaimer}>
          Day Well is a lifestyle tool, not medical advice.
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className={styles.dashboard}>
        <section className={styles.stateCard} role="alert">
          <AlertCircle size={24} aria-hidden="true" />
          <div className={styles.stateCopy}>
            <h1>Your dashboard couldn’t load</h1>
            <p>{error}</p>
            <button
              className={styles.primaryButton}
              type="button"
              onClick={reload}
            >
              Try again
            </button>
          </div>
        </section>
        <p className={styles.disclaimer}>
          Day Well is a lifestyle tool, not medical advice.
        </p>
      </main>
    );
  }

  return (
    <main className={styles.dashboard}>
      <div className={styles.content}>
        <header className={styles.pageHeader}>
          <div className={styles.greeting}>
            <p className={styles.eyebrow}>YOUR DAYWELL DASHBOARD</p>
            <h1>
              {timeGreeting}
              {firstName ? `, ${firstName}` : ""}.
            </h1>
            <p className={styles.supportingText}>
              Small steps count. Start where you are.
            </p>
            <p className={styles.dateLabel}>
              <CalendarDays size={16} aria-hidden="true" />
              <span>{todayLabel}</span>
            </p>
          </div>

          <section className={styles.energyCard} aria-labelledby="energy-title">
            <div className={styles.energyHeading}>
              <div>
                <p className={styles.eyebrow}>ENERGY CHECK-IN</p>
                <h2 id="energy-title">How is your energy today?</h2>
              </div>
            </div>
            <div
              className={styles.energyOptions}
              role="group"
              aria-label="Choose your energy level"
            >
              {ENERGY_LEVELS.map(({ value, label, Icon }) => (
                <button
                  className={`${styles.energyOption} ${
                    energy === value ? styles.energySelected : ""
                  }`}
                  type="button"
                  key={value}
                  aria-pressed={energy === value}
                  onClick={() => handleEnergyChange(value)}
                >
                  <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>
        </header>

        {isLightDay && (
          <div className={styles.lightDayBanner} role="status">
            <Leaf size={18} aria-hidden="true" />
            <p>
              <strong>Light Day</strong>
              <span>
                {showAllTasks
                  ? "Showing your full task list."
                  : "Showing essential tasks first."}
              </span>
            </p>
            {hiddenTaskCount > 0 && (
              <button
                type="button"
                className={styles.showAllButton}
                aria-pressed={showAllTasks}
                onClick={() => setShowAllTasks((visible) => !visible)}
              >
                {showAllTasks ? "Show essential only" : "Show all"}
              </button>
            )}
          </div>
        )}

        {scheduleNotice && !panel && (
          <div className={styles.lightDayBanner} role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <p>
              <strong>Step scheduled</strong>
              <span>{scheduleNotice}</span>
            </p>
          </div>
        )}

        {actionError && !panel && (
          <div className={styles.actionError} role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <p>{actionError}</p>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={clearActionError}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className={styles.dashboardGrid}>
          <section
            className={styles.progressCard}
            aria-labelledby="progress-title"
          >
            <div className={styles.cardHeading}>
              <div>
                <p className={styles.eyebrow}>YOUR PROGRESS</p>
                <h2 id="progress-title">Today and this week</h2>
              </div>
            </div>

            <div className={styles.todayProgress}>
              <div
                className={styles.progressRing}
                role="img"
                aria-label={`${progress}% complete: ${doneCount} of ${progressTotal} non-skipped tasks done`}
              >
                <svg viewBox="0 0 84 84" aria-hidden="true">
                  <circle
                    className={styles.ringTrack}
                    cx="42"
                    cy="42"
                    r="34"
                    pathLength="100"
                  />
                  <circle
                    className={styles.ringValue}
                    cx="42"
                    cy="42"
                    r="34"
                    pathLength="100"
                    strokeDasharray="100 100"
                    strokeDashoffset={100 - progress}
                  />
                </svg>
                <span>{progress}%</span>
              </div>
              <div className={styles.progressSummary}>
                <h3>Today’s progress</h3>
                <p>
                  {doneCount} of {progressTotal} non-skipped{" "}
                  {progressTotal === 1 ? "task" : "tasks"} done
                </p>
                {skippedCount > 0 && (
                  <p className={styles.skippedSummary}>
                    {skippedCount} skipped {skippedCount === 1 ? "task" : "tasks"}
                  </p>
                )}
              </div>
            </div>

            <div className={styles.weeklySection}>
              <div className={styles.weeklyHeading}>
                <h3>Weekly progress</h3>
                <span>Last 7 days</span>
              </div>
              {weekly === null || weekly.length === 0 ? (
                <p className={styles.weeklyEmpty}>
                  Weekly progress isn’t available right now.
                </p>
              ) : (
                <ul className={styles.weeklyList} aria-label="Weekly progress">
                  {weekly.map((item) => (
                    <li
                      className={styles.weeklyDay}
                      key={item.date}
                      aria-label={`${formatWeekDate(item.date)}: ${item.progress}% progress`}
                    >
                      <span className={styles.weekDayName}>{item.day}</span>
                      <span
                        className={styles.weeklyIndicator}
                        role="img"
                        aria-label={`${item.progress}%`}
                      >
                        <svg viewBox="0 0 36 36" aria-hidden="true">
                          <circle
                            className={styles.weeklyTrack}
                            cx="18"
                            cy="18"
                            r="15"
                            pathLength="100"
                          />
                          <circle
                            className={styles.weeklyValue}
                            cx="18"
                            cy="18"
                            r="15"
                            pathLength="100"
                            strokeDasharray="100 100"
                            strokeDashoffset={100 - item.progress}
                          />
                        </svg>
                      </span>
                      <span className={styles.weekProgressValue}>
                        {item.progress}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className={styles.tasksCard} aria-labelledby="tasks-title">
            <div className={styles.tasksHeading}>
              <div>
                <p className={styles.eyebrow}>YOUR ROUTINE</p>
                <h2 id="tasks-title">Today’s steps</h2>
              </div>
              {tasks.length > 0 && (
                <button
                  className={styles.addButton}
                  type="button"
                  onClick={openAddPanel}
                >
                  <Plus size={18} aria-hidden="true" />
                  <span>Add a step</span>
                </button>
              )}
            </div>

            {tasks.length === 0 ? (
              <div className={styles.emptyState}>
                <CheckCircle2 size={28} aria-hidden="true" />
                <h3>A fresh start</h3>
                <p>
                  Add a small step to make today’s routine your own.
                </p>
                <button
                  className={styles.primaryButton}
                  type="button"
                  onClick={openAddPanel}
                >
                  <Plus size={18} aria-hidden="true" />
                  Add your first step
                </button>
              </div>
            ) : (
              <>
                {groups.length > 0 ? (
                  <div className={styles.taskGroups} aria-label="Tasks by time">
                    {groups.map((group) => (
                      <section
                        className={styles.taskGroup}
                        key={group.name}
                        aria-labelledby={`group-${group.name.toLowerCase()}`}
                      >
                        <h3
                          className={styles.groupHeading}
                          id={`group-${group.name.toLowerCase()}`}
                        >
                          {group.name}
                          <span>{group.tasks.length}</span>
                        </h3>
                        <ul className={styles.taskList}>
                          {group.tasks.map((task) => (
                            <li key={task.id}>
                              <TaskRow
                                task={task}
                                displayTime={formatTaskTime(task.time)}
                                onDone={() => void markDone(task.id)}
                                onSkip={() =>
                                  void (task.status === "skipped"
                                    ? markPending(task.id)
                                    : markSkipped(task.id))
                                }
                                onEdit={() => openEditPanel(task)}
                                onDelete={() => confirmDelete(task)}
                              />
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className={styles.noActiveTasks}>
                    <CheckCircle2 size={22} aria-hidden="true" />
                    <p>
                      {isLightDay && allEssentialStepsDone
                        ? "All your essential steps are done. Nice work!"
                        : isLightDay && !showAllTasks && essentialTasks.length === 0
                          ? "No essential steps are set for today. Show all to view your full routine."
                          : isLightDay && !showAllTasks
                            ? "No essential steps are visible. You can show the full list above."
                            : "You’re all caught up for now."}
                    </p>
                  </div>
                )}

                {completedTasks.length > 0 && (
                  <details className={styles.completedSection}>
                    <summary>
                      <span>Completed tasks</span>
                      <span className={styles.completedCount}>
                        {completedTasks.length}
                      </span>
                    </summary>
                    <ul className={styles.taskList}>
                      {completedTasks.map((task) => (
                        <li key={task.id}>
                          <TaskRow
                            task={task}
                            displayTime={formatTaskTime(task.time)}
                            onReopen={() => void markPending(task.id)}
                            onEdit={() => openEditPanel(task)}
                            onDelete={() => confirmDelete(task)}
                          />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            )}
          </section>
        </div>

        <p className={styles.disclaimer}>
          Day Well is a lifestyle tool, not medical advice.
        </p>
      </div>

      {panel && (
        <TaskEditorPanel
          key={panel.mode === "edit" ? `edit-${panel.task.id}` : "add"}
          task={panel.mode === "edit" ? panel.task : null}
          actionError={actionError}
          clearActionError={clearActionError}
          onSave={savePanelTask}
          onClose={() => setPanel(null)}
        />
      )}
    </main>
  );
}

export default DashboardPage;
