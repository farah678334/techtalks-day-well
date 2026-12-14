"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  Plus,
  RotateCcw,
  Target,
  Trash2,
} from "lucide-react";
import Button from "../../../components/Button";
import Input from "../../../components/Input";
import {
  createGoal,
  deleteGoal,
  listGoals,
  updateGoal,
} from "../../../services/goals";
import styles from "./page.module.css";

const MAX_TITLE = 200;
const MAX_TARGET = 500;
const FILTERS = ["All", "Active", "Done"];
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// "2026-12-31" -> "Dec 31, 2026" (no Date object, so no time zone surprises)
function formatDate(value) {
  const [year, month, day] = value.split("-");
  return `${MONTHS[Number(month) - 1]} ${Number(day)}, ${year}`;
}

function messageFor(error) {
  if (error.status) return error.message;
  return "Could not reach the server. Please check your connection and try again.";
}

export default function AddGoalPage() {
  const router = useRouter();

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [filter, setFilter] = useState("All");

  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [endDate, setEndDate] = useState("");
  const [formError, setFormError] = useState("");
  const [adding, setAdding] = useState(false);

  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [actionError, setActionError] = useState("");

  // Load my goals
  useEffect(() => {
    let cancelled = false;

    listGoals()
      .then((data) => {
        if (!cancelled) setGoals(data);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e.status === 401) {
          setNeedsLogin(true);
          router.replace("/signin");
        } else {
          setLoadError(messageFor(e));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey, router]);

  function retryLoad() {
    setLoadError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  // A 401 sends the user to /signin, any other error is shown with `report`
  function handleError(error, report) {
    if (error.status === 401) {
      setNeedsLogin(true);
      router.replace("/signin");
      return;
    }
    report(messageFor(error));
  }

  async function handleAdd(event) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanTarget = target.trim();

    if (!cleanTitle) {
      setFormError("Enter a title");
      return;
    }
    if (cleanTitle.length > MAX_TITLE) {
      setFormError(`The title is too long (${MAX_TITLE} characters max)`);
      return;
    }
    if (cleanTarget.length > MAX_TARGET) {
      setFormError(`The target is too long (${MAX_TARGET} characters max)`);
      return;
    }

    setAdding(true);
    setFormError("");
    try {
      const goal = await createGoal({
        title: cleanTitle,
        target: cleanTarget,
        end_date: endDate,
      });
      setGoals((current) => [goal, ...current]);
      setFilter("All");
      setTitle("");
      setTarget("");
      setEndDate("");
    } catch (e) {
      handleError(e, setFormError);
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(goal) {
    const next = goal.status === "Done" ? "Active" : "Done";
    setBusyId(goal.id);
    setActionError("");
    try {
      const updated = await updateGoal(goal.id, { status: next });
      setGoals((current) =>
        current.map((g) => (g.id === updated.id ? updated : g))
      );
    } catch (e) {
      handleError(e, setActionError);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(goal) {
    setBusyId(goal.id);
    setActionError("");
    try {
      await deleteGoal(goal.id);
      setGoals((current) => current.filter((g) => g.id !== goal.id));
      setConfirmId(null);
    } catch (e) {
      handleError(e, setActionError);
    } finally {
      setBusyId(null);
    }
  }

  const total = goals.length;
  const doneCount = goals.filter((g) => g.status === "Done").length;
  const activeCount = total - doneCount;
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);
  const counts = { All: total, Active: activeCount, Done: doneCount };
  const visible =
    filter === "All" ? goals : goals.filter((g) => g.status === filter);

  let progressText = "No goals yet. Start with one small step.";
  if (total > 0 && doneCount === total) {
    progressText = `All ${total} ${total === 1 ? "goal" : "goals"} done. Nice work!`;
  } else if (total > 0) {
    progressText = `${doneCount} of ${total} goals done`;
  }

  let empty = {
    title: "Nothing done yet",
    text: "Mark a goal as done and it will show up here.",
  };
  if (total === 0) {
    empty = {
      title: "No goals yet",
      text: "Add a small one above. Something you can do today is perfect.",
    };
  } else if (filter === "Active") {
    empty = {
      title: "No active goals",
      text: "Everything is done. Add a new goal when you are ready.",
    };
  }

  if (needsLogin) {
    return (
      <main className={styles.page}>
        <p className={styles.status} role="status">
          Taking you to sign in...
        </p>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroIcon}>
          <Target size={26} aria-hidden="true" />
        </div>
        <div className={styles.heroBody}>
          <h1 className={styles.title}>Your goals</h1>
          <p className={styles.subtitle}>
            Small goals count. Pick one to work toward.
          </p>
          <p className={styles.progressText}>{progressText}</p>
          {total > 0 && (
            <div
              className={styles.bar}
              role="progressbar"
              aria-label="Goals done"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div className={styles.barFill} style={{ width: `${percent}%` }} />
            </div>
          )}
        </div>
      </section>

      <form className={styles.card} onSubmit={handleAdd}>
        <h2 className={styles.cardTitle}>Add a goal</h2>
        <div className={styles.formGrid}>
          <Input
            label="Goal title"
            name="goal-title"
            placeholder="For example: Walk every morning"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError("");
            }}
          />
          <Input
            label="Target (optional)"
            name="goal-target"
            placeholder="Like Walk 20 min"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
          <Input
            label="End date (optional)"
            name="goal-end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className={styles.formFooter}>
          <Button type="submit" disabled={adding}>
            <span className={styles.btnContent}>
              <Plus size={16} aria-hidden="true" />
              {adding ? "Adding..." : "Add goal"}
            </span>
          </Button>
          {formError && (
            <p className={styles.errorBox} role="alert">
              {formError}
            </p>
          )}
        </div>
      </form>

      <section className={styles.card}>
        <div className={styles.listHeader}>
          <h2 className={styles.cardTitle}>Goals</h2>
          <div className={styles.filters} role="group" aria-label="Filter goals">
            {FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                className={`${styles.filter} ${
                  filter === name ? styles.filterActive : ""
                }`}
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
              >
                {name} <span className={styles.count}>{counts[name]}</span>
              </button>
            ))}
          </div>
        </div>

        {actionError && (
          <p className={styles.errorBox} role="alert">
            {actionError}
          </p>
        )}

        {loading ? (
          <p className={styles.status} role="status">
            Loading your goals...
          </p>
        ) : loadError ? (
          <div className={styles.empty}>
            <p className={styles.errorBox} role="alert">
              {loadError}
            </p>
            <div className={styles.retry}>
              <Button onClick={retryLoad}>Try again</Button>
            </div>
          </div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}>
            <Target size={32} className={styles.emptyIcon} aria-hidden="true" />
            <p className={styles.emptyTitle}>{empty.title}</p>
            <p>{empty.text}</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {visible.map((goal) => {
              const isDone = goal.status === "Done";
              const busy = busyId === goal.id;

              return (
                <li
                  key={goal.id}
                  className={`${styles.goal} ${isDone ? styles.goalDone : ""}`}
                >
                  <div className={styles.goalMain}>
                    <h3 className={styles.goalTitle}>{goal.title}</h3>
                    {(goal.target || goal.end_date) && (
                      <p className={styles.meta}>
                        {goal.target && (
                          <span className={styles.metaItem}>
                            <Target size={14} aria-hidden="true" />
                            {goal.target}
                          </span>
                        )}
                        {goal.end_date && (
                          <span className={styles.metaItem}>
                            <CalendarDays size={14} aria-hidden="true" />
                            {formatDate(goal.end_date)}
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <div className={styles.actions}>
                    <span
                      className={`${styles.pill} ${
                        isDone ? styles.pillDone : styles.pillActive
                      }`}
                    >
                      {goal.status}
                    </span>

                    {confirmId === goal.id ? (
                      <div className={styles.confirm} role="group" aria-label="Confirm delete">
                        <span className={styles.confirmText}>Delete this goal?</span>
                        <button
                          type="button"
                          className={`${styles.smallBtn} ${styles.dangerBtn}`}
                          onClick={() => handleDelete(goal)}
                          disabled={busy}
                        >
                          {busy ? "Deleting..." : "Yes, delete"}
                        </button>
                        <button
                          type="button"
                          className={styles.smallBtn}
                          onClick={() => setConfirmId(null)}
                          disabled={busy}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={styles.smallBtn}
                          onClick={() => handleToggle(goal)}
                          disabled={busy}
                        >
                          {isDone ? (
                            <RotateCcw size={16} aria-hidden="true" />
                          ) : (
                            <Check size={16} aria-hidden="true" />
                          )}
                          {isDone ? "Reopen" : "Mark done"}
                        </button>
                        <button
                          type="button"
                          className={`${styles.smallBtn} ${styles.iconBtn}`}
                          onClick={() => setConfirmId(goal.id)}
                          disabled={busy}
                          aria-label={`Delete ${goal.title}`}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}