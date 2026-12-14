"use client";

import {
  Check,
  Footprints,
  MoreHorizontal,
  Moon,
  Pencil,
  RotateCcw,
  SkipForward,
  Trash2,
  UserRound,
  Utensils,
} from "lucide-react";
import styles from "./TaskRow.module.css";

const categoryIcons = {
  Nutrition: Utensils,
  Movement: Footprints,
  Rest: Moon,
  Personal: UserRound,
};

export default function TaskRow({
  task,
  displayTime,
  onDone,
  onSkip,
  onReopen,
  onEdit,
  onDelete,
}) {
  const CategoryIcon = categoryIcons[task.category] ?? UserRound;
  const isDone = task.status === "done";
  const isSkipped = task.status === "skipped";

  return (
    <article
      className={`${styles.taskRow} ${
        isDone ? styles.done : isSkipped ? styles.skipped : ""
      }`}
    >
      <span className={styles.categoryIcon} aria-hidden="true">
        <CategoryIcon size={20} strokeWidth={1.8} />
      </span>

      <div className={styles.taskCopy}>
        <h3 className={styles.taskTitle}>{task.title}</h3>
        <div className={styles.taskDetails}>
          <span>{task.category}</span>
          <span aria-hidden="true">·</span>
          <span>{displayTime}</span>
          {task.isEssential && (
            <span className={styles.essential}>Essential</span>
          )}
          {isSkipped && <span className={styles.status}>Skipped</span>}
        </div>
      </div>

      <div className={styles.taskActions}>
        {isDone ? (
          <button
            className={styles.secondaryAction}
            type="button"
            onClick={onReopen}
            aria-label={`Reopen ${task.title}`}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>Reopen</span>
          </button>
        ) : (
          <>
            <button
              className={styles.doneAction}
              type="button"
              onClick={onDone}
              aria-label={`Mark ${task.title} done`}
            >
              <Check size={16} aria-hidden="true" />
              <span>Done</span>
            </button>
            <button
              className={styles.secondaryAction}
              type="button"
              onClick={onSkip}
              aria-label={
                isSkipped
                  ? `Undo skipping ${task.title}`
                  : `Skip ${task.title}`
              }
            >
              {isSkipped ? (
                <RotateCcw size={16} aria-hidden="true" />
              ) : (
                <SkipForward size={16} aria-hidden="true" />
              )}
              <span>{isSkipped ? "Undo skip" : "Skip"}</span>
            </button>
          </>
        )}

        <details className={styles.moreMenu}>
          <summary
            aria-label={`More actions for ${task.title}`}
            title="More actions"
          >
            <MoreHorizontal size={20} aria-hidden="true" />
          </summary>
          <div className={styles.menuItems}>
            <button
              type="button"
              onClick={(event) => {
                event.currentTarget.closest("details").open = false;
                onEdit();
              }}
            >
              <Pencil size={16} aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.currentTarget.closest("details").open = false;
                onDelete();
              }}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </button>
          </div>
        </details>
      </div>
    </article>
  );
}
