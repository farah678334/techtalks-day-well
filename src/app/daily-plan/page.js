
"use client";
import { resetTasksForNewDay } from "../../lib/taskUtils";
import { useEffect, useState } from "react";
import {
  Utensils,
  Footprints,
  Moon,
  UserRound,
  Check,
  Leaf,
} from "lucide-react";

import styles from "./page.module.css";
import { getInstructions } from "../../services/instructions";
import {
  saveTaskCompletion,
  deleteTaskCompletion,
} from "../../services/taskCompletions";

const categories = [
  {
    name: "Nutrition",
    icon: Utensils,
    description: "Nourish your body",
  },
  {
    name: "Movement",
    icon: Footprints,
    description: "Move at your own pace",
  },
  {
    name: "Rest",
    icon: Moon,
    description: "Give yourself time to recharge",
  },
  {
    name: "Personal",
    icon: UserRound,
    description: "Your personal little steps",
  },
];

function resetTaskStatuses(tasks) {
  return tasks.map((task) => ({
    ...task,
    done: false,
    skipped: false,
  }));
}

function formatTaskTime(time) {
  if (!time) return "";

  // Keep older AM/PM values readable.
  if (/AM|PM/i.test(time)) return time;

  const match = time.match(/^(\d{1,2}):(\d{2})$/);

  if (!match) return time;

  const date = new Date(
    2000,
    0,
    1,
    Number(match[1]),
    Number(match[2])
  );

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function DailyPlanPage() {
  const [dailyTasks, setDailyTasks] = useState([]);
  const [lightDay, setLightDay] = useState(false);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [formattedDate, setFormattedDate] = useState("");

  // Load the same tasks used by the Dashboard.
  // Load tasks and check whether a new day has started.
useEffect(() => {
  const loadTasks = async () => {
    const savedTasks = localStorage.getItem("daywell-tasks");
    const savedLightDay = localStorage.getItem("daywell-light-day");

    let tasksForToday = [];

    // Restore Light Day Mode.
    if (savedLightDay !== null) {
      setLightDay(JSON.parse(savedLightDay));
    }

    // Restore saved task statuses.
    if (savedTasks) {
      try {
        const parsedTasks = JSON.parse(savedTasks);
        tasksForToday = resetTasksForNewDay(parsedTasks);
      } catch (error) {
        console.error("Could not load saved tasks:", error);
      }
    }

    try {
      // Get instructions from the backend.
      const instructions = await getInstructions();

      // Preserve previously saved completion statuses.
      const updatedTasks = instructions.map((task) => {
        const savedTask = tasksForToday.find(
          (saved) => saved.id === task.id
        );

        return {
          ...task,
          done: savedTask?.done ?? false,
          skipped: savedTask?.skipped ?? false,
        };
      });

      setDailyTasks(updatedTasks);
    } catch (error) {
      console.error("Failed to load instructions:", error);
      setDailyTasks(tasksForToday);
    }

    setFormattedDate(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    );

    setTasksLoaded(true);
  };

  loadTasks();
}, []);
  // Save task changes using the Dashboard's storage key.
  useEffect(() => {
    if (!tasksLoaded) return;

    localStorage.setItem(
      "daywell-tasks",
      JSON.stringify(dailyTasks)
    );
  }, [dailyTasks, tasksLoaded]);

  useEffect(() => {
  if (!tasksLoaded) return;

  localStorage.setItem(
    "daywell-light-day",
    JSON.stringify(lightDay)
  );
}, [lightDay, tasksLoaded]);

  // Calculate daily progress.
  const visibleTasks = lightDay
  ? dailyTasks.filter((task) => task.essential)
  : dailyTasks;

const completedTasks = visibleTasks.filter(
  (task) => task.done
).length;

const skippedTasks = visibleTasks.filter(
  (task) => task.skipped
).length;

// Tasks that are not skipped.
const totalTasks = visibleTasks.length - skippedTasks;

// Calculate progress.
const progress =
  totalTasks > 0
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

// Check if every visible task has been skipped.
const allTasksSkipped =
  visibleTasks.length > 0 && skippedTasks === visibleTasks.length;

  // Complete or uncomplete a task.
  const toggleTask = async (taskId) => {
  const task = dailyTasks.find((item) => item.id === taskId);

  if (!task) return;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  try {
    if (task.done) {
      await deleteTaskCompletion(taskId, today);
    } else {
      if (task.skipped) {
        await deleteTaskCompletion(taskId, today);
      }

      await saveTaskCompletion(taskId, today, "Done");
    }

    setDailyTasks((previousTasks) =>
      previousTasks.map((item) =>
        item.id === taskId
          ? { ...item, done: !task.done, skipped: false }
          : item
      )
    );
  } catch (error) {
    console.error("Failed to update task completion:", error);
    alert(error.message || "Could not update the task. Please try again.");
  }
};
    // Skip or un-skip a task.
  const skipTask = async (taskId) => {
  const task = dailyTasks.find((item) => item.id === taskId);

  if (!task) return;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  try {
    if (task.skipped) {
      // Undo Skip
      await deleteTaskCompletion(taskId, today);
    } else {
      // If the task was Done, remove that status first.
      if (task.done) {
        await deleteTaskCompletion(taskId, today);
      }

      // Save the new Skipped status.
      await saveTaskCompletion(taskId, today, "Skipped");
    }

    setDailyTasks((previousTasks) =>
      previousTasks.map((item) =>
        item.id === taskId
          ? {
              ...item,
              skipped: !task.skipped,
              done: false,
            }
          : item
      )
    );
  } catch (error) {
    console.error("Failed to update Skip status:", error);
    alert(error.message || "Could not update the task. Please try again.");
  }
};
  return (
    <main className={styles.dailyPlan}>
      {/* Page header */}
<header className={styles.header}>
  <div className={styles.headerContent}>
    <p className={styles.eyebrow}>DAYWELL</p>

    <h1>Your Daily Plan</h1>

    <p className={styles.headerSentence}>
      Your day, your pace. Let's make today a little better.
    </p>

    <p className={styles.date}>{formattedDate}</p>

    {lightDay && (
      <span className={styles.lightDayBadge}>
        <Leaf size={14} />
        Light Day Mode
      </span>
    )}
  </div>

  {/* Decorative hills and leaf */}
  <svg
    viewBox="0 0 340 45"
    className={styles.headerHills}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M0 28 Q70 2 145 27 T340 20 L340 45 L0 45Z"
      fill="#397A50"
    />
    <path
      d="M0 37 Q85 14 170 35 T340 30 L340 45 L0 45Z"
      fill="#78A85D"
    />
    <path
      d="M275 30 Q280 12 294 16 Q290 29 275 30Z"
      fill="#B4CC83"
    />
    <path
      d="M275 30 L291 18"
      stroke="#1B5E3F"
      strokeWidth="1.5"
    />
  </svg>
</header>

      {/* Daily progress */}
      <section className={styles.progressCard}>
        <div className={styles.progressHeader}>
          <div>
            <h2>Your daily progress</h2>
              <p>
                {allTasksSkipped
                ? "All tasks skipped. A fresh start awaits tomorrow!"
                : `${completedTasks} of ${totalTasks} tasks completed`}
              </p>

          </div>

          <span className={styles.progressPercentage}>
            {progress}%
          </span>
        </div>

        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      {/* Daily task categories */}
      <section className={styles.categoriesSection}>
        {categories.map((category) => {
          const CategoryIcon = category.icon;

          const categoryTasks = visibleTasks 
            .filter((task) => task.category === category.name)
            .sort((a, b) => {
              return (a.time || "").localeCompare(b.time || "");
            });

          return (
            <section
              key={category.name}
              className={`${styles.categorySection} ${
              styles[category.name.toLowerCase()]
             }`}
            >
              <div className={styles.categoryHeader}>
                <div className={styles.categoryIcon}>
                  <CategoryIcon size={22} />
                </div>

                <div>
                  <h2>{category.name}</h2>
                  <p>{category.description}</p>
                </div>
              </div>

              {categoryTasks.length > 0 ? (
  <div className={styles.taskList}>
    {categoryTasks.map((task) => (
      <div
        key={task.id}
        className={`${styles.task} ${
          task.done ? styles.completed : ""
        } ${task.skipped ? styles.skipped : ""}`}
      >
        {/* Done checkbox */}
        <button
          type="button"
          className={styles.checkButton}
          onClick={() => toggleTask(task.id)}
          aria-label={
            task.done
              ? `Mark ${task.title} as incomplete`
              : `Mark ${task.title} as complete`
          }
          aria-pressed={task.done}
        >
          {task.done && <Check size={16} />}
        </button>

        {/* Task information */}
        <div className={styles.taskInfo}>
          <h3>{task.title}</h3>

          {task.essential && (
            <span className={styles.essentialLabel}>
              Essential
            </span>
          )}
        </div>

        {/* Task time */}
        {task.time && (
          <span className={styles.taskTime}>
            {formatTaskTime(task.time)}
          </span>
        )}

        {/* Skipped status and Undo */}
        {task.skipped && (
          <>
            <span className={styles.skippedLabel}>
              Skipped
            </span>

            <button
              type="button"
              className={styles.skipButton}
              onClick={() => skipTask(task.id)}
            >
              Undo
            </button>
          </>
        )}

        {/* Skip button for pending tasks */}
        {!task.skipped && !task.done && (
          <button
            type="button"
            className={styles.skipButton}
            onClick={() => skipTask(task.id)}
          >
            Skip
          </button>
        )}
      </div>
    ))}
  </div>
) : (
  <p className={styles.emptyCategory}>
    No tasks in this category yet.
  </p>
)}
            </section>
          );
        })}
      </section>

      {/* Gentle reminder */}
      <section className={styles.reminderCard}>
  <div className={styles.reminderHeader}>
    <div className={styles.reminderTitle}>
      <div className={styles.reminderIcon}>
        <Leaf size={21} />
      </div>
      <h2>A gentle reminder</h2>
    </div>
  </div>

  <div className={styles.reminderText}>
    <p>You don't have to do everything perfectly.</p>
    <p>Take your day one step at a time.</p>
  </div>
</section>
    </main>
  );
}
