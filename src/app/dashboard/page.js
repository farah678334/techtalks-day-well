"use client";
import { resetTasksForNewDay } from "../../lib/taskUtils";
import { useState, useEffect } from "react";
import styles from "./page.module.css";
import {
  CloudSun,
  Leaf,
  Sun,
  UserRound,
  Utensils,
  Footprints,
  Moon,
  Trash2,
  MoonStar,
  CalendarDays,
} from "lucide-react";
import {
  getInstructions,
  addInstruction,
  deleteInstruction,
} from "../../services/instructions";
import { getWeeklyProgress } from "../../services/progress";
import {
  saveTaskCompletion,
  deleteTaskCompletion,
} from "../../services/taskCompletions";

function formatTime(time) {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time);
  if (!match) return time;

  const hours = Number(match[1]);
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;

  return `${hour12}:${match[2]} ${suffix}`;
}

function getTaskIcon(category) {
  if (category === "Personal") return <UserRound size={22} />;
  if (category === "Nutrition") return <Utensils size={22} />;
  if (category === "Movement") return <Footprints size={22} />;
  return <Moon size={22} />;
}

export default function DashboardPage() {
  const [dailyTasks, setDailyTasks] = useState([]);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
const [newTaskTitle, setNewTaskTitle] = useState("");
const [newTaskCategory, setNewTaskCategory] = useState("Personal");
const [newTaskTime, setNewTaskTime] = useState("");
const [newTaskEssential, setNewTaskEssential] = useState(false);
const [energy, setEnergy] = useState("Good");
const [lightDay, setLightDay] = useState(false);
const [formattedDate, setFormattedDate] = useState("");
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
      const parsedTasks = JSON.parse(savedTasks);
      tasksForToday = resetTasksForNewDay(parsedTasks);
    }

    try {
      // Get instructions from the backend.
      const instructions = await getInstructions();

      // Keep previously saved completion statuses.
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

      // Restore the icons.
      const tasksWithIcons = updatedTasks.map((task) => ({
        ...task,
        icon:
          task.category === "Personal" ? (
            <UserRound size={22} />
          ) : task.category === "Nutrition" ? (
            <Utensils size={22} />
          ) : task.category === "Movement" ? (
            <Footprints size={22} />
          ) : (
            <Moon size={22} />
          ),
      }));

      setDailyTasks(tasksWithIcons);
    } catch (error) {
      console.error("Failed to load instructions:", error);

      // If the API fails, keep the previously saved tasks.
      setDailyTasks(tasksForToday);
    }

    setTasksLoaded(true);
  };

  loadTasks();
}, []);
   useEffect(() => {
  if (!tasksLoaded) return;

  localStorage.setItem("daywell-tasks", JSON.stringify(dailyTasks));
  }, [dailyTasks, tasksLoaded]);

  useEffect(() => {
  if (!tasksLoaded) return;

  localStorage.setItem("daywell-light-day", JSON.stringify(lightDay));
  }, [lightDay, tasksLoaded]);
   const [weeklyData, setWeeklyData] = useState([]);

  useEffect(() => {
    getWeeklyProgress()
      .then(setWeeklyData)
      .catch(() => setWeeklyData([]));
  }, []);
  useEffect(() => {
  setFormattedDate(
    new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    })
  );
}, []);

  const weeklyAverage = weeklyData.length
    ? Math.round(
        weeklyData.reduce((total, item) => total + item.progress, 0) /
          weeklyData.length
      )
    : 0;


  const visibleTasks = lightDay
  ? dailyTasks.filter((task) => task.essential)
  : dailyTasks;

const completedTasks = visibleTasks.filter((task) => task.done).length;

const progress = visibleTasks.length > 0
  ? Math.round((completedTasks / visibleTasks.length) * 100)
  : 0;
  async function toggleTask(id) {
  const task = dailyTasks.find((item) => item.id === id);

  if (!task) return;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  try {
    if (task.done) {
      await deleteTaskCompletion(id, today);
    } else {
      if (task.skipped) {
        await deleteTaskCompletion(id, today);
      }

      await saveTaskCompletion(id, today, "Done");
    }

    setDailyTasks((previousTasks) =>
      previousTasks.map((item) =>
        item.id === id
          ? { ...item, done: !task.done, skipped: false }
          : item
      )
    );
  } catch (error) {
    console.error("Failed to update task completion:", error);
    alert(error.message || "Could not update the task. Please try again.");
  }
}
  
const deleteTask = async (taskId) => {
  const confirmed = window.confirm(
    "Delete this instruction and its history?"
  );

  if (!confirmed) return;

  try {
    await deleteInstruction(taskId);

    setDailyTasks((currentTasks) =>
      currentTasks.filter((task) => task.id !== taskId)
    );
  } catch (error) {
    console.error("Failed to delete instruction:", error);
    alert(error.message || "Could not delete the task. Please try again.");
  }
};
async function addTask(event) {
  event.preventDefault();

  if (!newTaskTitle.trim()) return;

  try {
    const instructionData = {
      title: newTaskTitle.trim(),
      instructions_type: "schedule",
      category: newTaskCategory,
      is_essential: newTaskEssential,
    };

    // Only send scheduled_time if the user selected a time.
    if (newTaskTime) {
      instructionData.scheduled_time = newTaskTime;
    }

    // Create the task in the backend.
    const savedInstruction = await addInstruction(instructionData);

    const newTask = {
      id: savedInstruction.id,
      title: savedInstruction.title,
      category: savedInstruction.category || "Personal",
      time: savedInstruction.scheduled_time || "Anytime",
      essential: savedInstruction.is_essential ?? false,
      done: false,
      skipped: false,
      icon:
        (savedInstruction.category || "Personal") === "Personal" ? (
          <UserRound size={22} />
        ) : savedInstruction.category === "Nutrition" ? (
          <Utensils size={22} />
        ) : savedInstruction.category === "Movement" ? (
          <Footprints size={22} />
        ) : (
          <Moon size={22} />
        ),
    };

    setDailyTasks((previousTasks) => [...previousTasks, newTask]);

    setNewTaskTitle("");
    setNewTaskEssential(false);
    setNewTaskCategory("Personal");
    setNewTaskTime("");
    setShowForm(false);
  } catch (error) {
    console.error("Failed to add instruction:", error);
    alert(error.message || "Could not add the task. Please try again.");
  }
}
  return (
    <main className={styles.dashboard}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>YOUR WELLNESS SPACE</p>
          <h1>Good morning, Sarah <span>☀️</span></h1>
          <p className={styles.subtitle}>
            Small steps today, stronger habits tomorrow.
          </p>
        </div>

        <div className={styles.dateBadge}>
            <CalendarDays size={16} />
          {formattedDate}
        </div>
      </header>

      <section className={styles.summary}>
        <div className={styles.progressCard}>
          <p className={styles.cardLabel}>TODAY'S PROGRESS</p>
          <h2>{progress}%</h2>
          <p>{completedTasks} of {visibleTasks.length} tasks completed</p>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className={styles.progressMessage}>
            {progress === 100
              ? "Amazing! You completed your plan. 🌟"
              : "Every little step counts. Keep going! 🌱"}
          </p>
        </div>

        <div className={styles.energyCard}>
  <p className={styles.cardLabel}>ENERGY TODAY</p>
  <h3 className={styles.energyQuestion}>How are you feeling?</h3>

  <div className={styles.energyOptions}>
    <button
      type="button"
      className={`${styles.energyOption} ${energy === "Low" ? styles.energySelected : ""}`}
      onClick={() => setEnergy("Low")}
    >
      <CloudSun size={24} strokeWidth={1.8} />
      <span>Low</span>
    </button>

    <button
      type="button"
      className={`${styles.energyOption} ${energy === "Okay" ? styles.energySelected : ""}`}
      onClick={() => setEnergy("Okay")}
    >
      <Leaf size={24} strokeWidth={1.8} />
      <span>Okay</span>
    </button>

    <button
      type="button"
      className={`${styles.energyOption} ${energy === "Good" ? styles.energySelected : ""}`}
      onClick={() => setEnergy("Good")}
    >
      <Sun size={24} strokeWidth={1.8} />
      <span>Good</span>
    </button>
  </div>

  <p className={styles.energyFeedback}>
    {energy === "Low"
      ? "Take it gently today. 🌿"
      : energy === "Okay"
      ? "One step at a time. 🌱"
      : "Glad you're feeling good! ☀️"}
  </p>
</div>

        <div className={styles.sleepCard}>
  <MoonStar size={28} className={styles.sleepIcon} />

  <p className={styles.cardLabel}>LAST NIGHT'S SLEEP</p>

  <h2>7h 30m</h2>

  <p>Your sleep summary</p>
</div>
      </section>

      <section className={styles.planSection}>
<div className={styles.lightDayCard}>
  <div className={styles.lightDayInfo}>
    <div className={styles.lightDayIcon}>
      <Leaf size={24} />
    </div>

    <div>
      <h3>Light Day Mode</h3>
      <p>Focus on your essential tasks today.</p>
    </div>
  </div>

  <button
    type="button"
    className={`${styles.lightDayToggle} ${
      lightDay ? styles.toggleActive : ""
    }`}
    onClick={() => setLightDay(!lightDay)}
    aria-label="Toggle Light Day Mode"
    aria-pressed={lightDay}
  >
    <span className={styles.toggleCircle}></span>
  </button>
</div>

        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.eyebrow}>YOUR ROUTINE</p>
            <h2>Today's little steps</h2>
          </div>
          <span className={styles.taskCount}>
            {completedTasks}/{visibleTasks.length}
          </span>
        </div>

        <div className={styles.taskList}>
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className={`${styles.task} ${task.done ? styles.completed : ""}`}
            >
              <button
                className={styles.checkButton}
                onClick={() => toggleTask(task.id)}
                aria-label={`Mark ${task.title} ${task.done ? "incomplete" : "complete"}`}
              >
                {task.done ? "✓" : ""}
              </button>

              <span className={styles.taskIcon}>{getTaskIcon(task.category)}</span>

              <div className={styles.taskInfo}>
                <h3>{task.title}</h3>
                <p>{task.category} ·{formatTime(task.time)}</p>
              </div>

              {task.done && <span className={styles.doneLabel}>Done</span>}
              <button
  type="button"
  className={styles.deleteTaskButton}
  onClick={() => deleteTask(task.id)}
  aria-label="Delete task"
>
  <Trash2 size={18} />
</button>
            </div>
            
          ))}
        </div>

<button
  className={styles.addTaskButton}
  onClick={() => setShowForm(!showForm)}
>
  + Add a little step
</button>

{showForm && (
  <form className={styles.addTaskForm} onSubmit={addTask}>
    <h3>Add a new routine</h3>

    <input
      type="text"
      placeholder="What would you like to do?"
      value={newTaskTitle}
      onChange={(event) => setNewTaskTitle(event.target.value)}
      required
    />

    <select
      value={newTaskCategory}
      onChange={(event) => setNewTaskCategory(event.target.value)}
    >
      <option value="Personal">Personal</option>
      <option value="Nutrition">Nutrition</option>
      <option value="Movement">Movement</option>
      <option value="Rest">Rest</option>
    </select>

    <input
      type="time"
      value={newTaskTime}
      onChange={(event) => setNewTaskTime(event.target.value)}
    />
    <label className={styles.essentialLabel}>
  <input
    type="checkbox"
    checked={newTaskEssential}
    onChange={(e) => setNewTaskEssential(e.target.checked)}
  />
  Mark as an essential task
</label>

    <div className={styles.formActions}>
      <button type="submit" className={styles.submitTaskButton}>
        Add Task
      </button>

      <button
        type="button"
        className={styles.cancelTaskButton}
        onClick={() => setShowForm(false)}
      >
        Cancel
      </button>
    </div>
  </form>
)}

      </section>

      <section className={styles.weeklySection}>
  <div className={styles.sectionHeader}>
    <div>
      <p className={styles.cardLabel}>YOUR JOURNEY</p>
      <h2>Weekly progress</h2>
    </div>
    <span className={styles.weeklyLabel}>Last 7 days</span>
  </div>
<p className={styles.weeklySummary}>
  Your average progress this week is{" "}
  <strong>{weeklyAverage}%</strong>. Keep taking small steps every day!
</p>
  <div className={styles.weeklyChart}>
    {<div className={styles.weeklyChart}>
  {weeklyData.map((item) => (
    <div className={styles.weeklyDay} key={item.day}>
      <div className={styles.weeklyBarArea}>
  <span className={styles.weeklyPercentage}>
    {item.progress}%
  </span>

  <div
    className={styles.weeklyBar}
    style={{ height: `${item.progress}%` }}
  ></div>
</div>

      <span className={styles.weeklyDayLabel}>{item.day}</span>
    </div>
  ))}
</div>}
  </div>
</section>

      <section className={styles.quoteCard}>
        <span>🌱</span>
        <div>
          <h2>A gentle reminder</h2>
          <p>
            You don't have to do everything perfectly.
            Taking care of yourself is progress, too.
          </p>
        </div>
      </section>
    </main>
  );
}