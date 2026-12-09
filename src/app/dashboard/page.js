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
import { tasksResponse } from "../../lib/supabase/fakeData";
import { getWeeklyProgress } from "../../services/progress";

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
  const [dailyTasks, setDailyTasks] = useState(tasksResponse.data);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);
const [newTaskTitle, setNewTaskTitle] = useState("");
const [newTaskCategory, setNewTaskCategory] = useState("Personal");
const [newTaskTime, setNewTaskTime] = useState("");
const [newTaskEssential, setNewTaskEssential] = useState(false);
const [energy, setEnergy] = useState("Good");
const [lightDay, setLightDay] = useState(false);
  useEffect(() => {
  const savedTasks = localStorage.getItem("daywell-tasks");
  const savedLightDay = localStorage.getItem("daywell-light-day");

  if (savedLightDay !== null) {
    setLightDay(JSON.parse(savedLightDay));
  }

  if (savedTasks) {
    // Reset task statuses if a new day has started.
    const parsedTasks = JSON.parse(savedTasks);
    const tasksForToday = resetTasksForNewDay(parsedTasks);

    // Restore the icons for each task.
    const restoredTasks = tasksForToday.map((task) => ({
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

    setDailyTasks(restoredTasks);
  }

  setTasksLoaded(true);
}, []);
useEffect(() => {
  if (!tasksLoaded) return;

  localStorage.setItem("daywell-tasks", JSON.stringify(dailyTasks));
}, [dailyTasks, tasksLoaded]);
useEffect(() => {
    if (!tasksLoaded) return;
  localStorage.setItem("daywell-light-day", JSON.stringify(lightDay));
}, [lightDay, tasksLoaded]);
const [formattedDate, setFormattedDate] = useState("");
useEffect(() => {
  setFormattedDate(
    new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    })
  );
}, []);
   const [weeklyData, setWeeklyData] = useState([]);

  useEffect(() => {
    getWeeklyProgress()
      .then(setWeeklyData)
      .catch(() => setWeeklyData([]));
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
  function toggleTask(id) {
    setDailyTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    );
  }
  const deleteTask = (taskId) => {
  setDailyTasks((currentTasks) =>
    currentTasks.filter((task) => task.id !== taskId)
  );
};
function addTask(event) {
  event.preventDefault();

  if (!newTaskTitle.trim()) return;

  const newTask = {
    id: Date.now(),
    title: newTaskTitle.trim(),
    category: newTaskCategory,
    time: newTaskTime || "Anytime",
    icon:
  newTaskCategory === "Personal" ? (
    <UserRound size={22} />
  ) : newTaskCategory === "Nutrition" ? (
    <Utensils size={22} />
  ) : newTaskCategory === "Movement" ? (
    <Footprints size={22} />
  ) : (
    <Moon size={22} />
  ),
    done: false,
    essential: newTaskEssential,
  };

  setDailyTasks((previousTasks) => [...previousTasks, newTask]);

  setNewTaskTitle("");
  setNewTaskEssential(false);
  setNewTaskCategory("Personal");
  setNewTaskTime("");
  setShowForm(false);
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