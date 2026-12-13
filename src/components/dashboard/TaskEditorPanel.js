"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import styles from "./TaskEditorPanel.module.css";

const CATEGORIES = ["Nutrition", "Movement", "Rest", "Personal"];
const WEEKDAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

function getLocalDateString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function TaskEditorPanel({
  task,
  actionError,
  clearActionError,
  onSave,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const weekdayGridRef = useRef(null);
  const dateRef = useRef(null);
  const initialRepeatDays =
    Array.isArray(task?.repeatDays) && task.repeatDays.length > 0
      ? [...task.repeatDays].sort((a, b) => a - b)
      : EVERY_DAY;
  const [title, setTitle] = useState(task?.title ?? "");
  const [category, setCategory] = useState(task?.category ?? "Personal");
  const [time, setTime] = useState(task?.time ?? "");
  const [isEssential, setIsEssential] = useState(
    Boolean(task?.isEssential)
  );
  const [scheduleMode, setScheduleMode] = useState(() => {
    if (task?.scheduledDate) return "date";
    return EVERY_DAY.every((day) => initialRepeatDays.includes(day))
      ? "everyday"
      : "days";
  });
  const [repeatDays, setRepeatDays] = useState(initialRepeatDays);
  const [scheduledDate, setScheduledDate] = useState(
    task?.scheduledDate ?? ""
  );
  const [validationError, setValidationError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const todayDate = getLocalDateString();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    titleRef.current?.focus();

    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  function clearErrors() {
    setValidationError("");
    if (actionError) clearActionError();
  }

  function toggleRepeatDay(day) {
    setRepeatDays((selectedDays) =>
      selectedDays.includes(day)
        ? selectedDays.filter((selectedDay) => selectedDay !== day)
        : [...selectedDays, day].sort((a, b) => a - b)
    );
    clearErrors();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setValidationError("Enter a title for this step.");
      titleRef.current?.focus();
      return;
    }

    if (scheduleMode === "days" && repeatDays.length === 0) {
      setValidationError("Choose at least one day.");
      weekdayGridRef.current?.querySelector("input")?.focus();
      return;
    }

    if (scheduleMode === "date" && (!scheduledDate || scheduledDate < todayDate)) {
      setValidationError("Choose today or a future date.");
      dateRef.current?.focus();
      return;
    }

    setValidationError("");
    setIsSaving(true);
    try {
      const saved = await onSave({
        title: trimmedTitle,
        category,
        time,
        isEssential,
        repeatDays:
          scheduleMode === "days"
            ? [...repeatDays].sort((a, b) => a - b)
            : EVERY_DAY,
        scheduledDate: scheduleMode === "date" ? scheduledDate : null,
      });
      if (saved) onClose();
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel(event) {
    event.preventDefault();
    if (!isSaving) onClose();
  }

  const panelTitle = task ? "Edit step" : "Add a step";

  return (
    <dialog
      ref={dialogRef}
      className={styles.panel}
      aria-modal="true"
      aria-labelledby="task-panel-title"
      onCancel={handleCancel}
    >
      <div className={styles.panelContent}>
        <header className={styles.panelHeader}>
          <div>
            <p className={styles.eyebrow}>YOUR ROUTINE</p>
            <h2 id="task-panel-title">{panelTitle}</h2>
          </div>
          <button
            className={styles.closeButton}
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close task editor"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>
            <span>Step name <span aria-hidden="true">*</span></span>
            <input
              ref={titleRef}
              autoComplete="off"
              maxLength={200}
              required
              value={title}
              disabled={isSaving}
              onChange={(event) => {
                setTitle(event.target.value);
                clearErrors();
              }}
              placeholder="e.g. Eat a healthy breakfast"
            />
          </label>

          <label className={styles.field}>
            <span>Category</span>
            <select
              value={category}
              disabled={isSaving}
              onChange={(event) => {
                setCategory(event.target.value);
                clearErrors();
              }}
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <fieldset className={styles.scheduleSection}>
            <legend>When would you like to do this?</legend>
            <div className={styles.scheduleModes}>
              {[
                { value: "everyday", label: "Every day" },
                { value: "days", label: "Choose days" },
                { value: "date", label: "One specific date" },
              ].map((mode) => (
                <label
                  className={`${styles.scheduleMode} ${
                    scheduleMode === mode.value
                      ? styles.scheduleModeSelected
                      : ""
                  }`}
                  key={mode.value}
                >
                  <input
                    type="radio"
                    name="schedule-mode"
                    value={mode.value}
                    checked={scheduleMode === mode.value}
                    disabled={isSaving}
                    onChange={() => {
                      setScheduleMode(mode.value);
                      clearErrors();
                    }}
                  />
                  <span>{mode.label}</span>
                </label>
              ))}
            </div>

            {scheduleMode === "days" && (
              <fieldset
                className={styles.weekdayFieldset}
                aria-invalid={validationError === "Choose at least one day."}
                aria-describedby={
                  validationError === "Choose at least one day."
                    ? "editor-error"
                    : undefined
                }
              >
                <legend>Choose one or more days</legend>
                <div
                  className={styles.weekdayGrid}
                  ref={weekdayGridRef}
                >
                  {WEEKDAYS.map(({ value, label }) => (
                    <label className={styles.weekdayOption} key={value}>
                      <input
                        type="checkbox"
                        value={value}
                        checked={repeatDays.includes(value)}
                        disabled={isSaving}
                        onChange={() => toggleRepeatDay(value)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {scheduleMode === "date" && (
              <label className={styles.field}>
                <span>Choose date</span>
                <input
                  ref={dateRef}
                  type="date"
                  required
                  min={todayDate}
                  value={scheduledDate}
                  disabled={isSaving}
                  aria-invalid={
                    validationError === "Choose today or a future date."
                  }
                  aria-describedby={
                    validationError === "Choose today or a future date."
                      ? "editor-error"
                      : undefined
                  }
                  onChange={(event) => {
                    setScheduledDate(event.target.value);
                    clearErrors();
                  }}
                />
              </label>
            )}
          </fieldset>

          <label className={styles.field}>
            <span>Time <span className={styles.optional}>Optional</span></span>
            <input
              type="time"
              value={time}
              disabled={isSaving}
              onChange={(event) => {
                setTime(event.target.value);
                clearErrors();
              }}
            />
          </label>

          <label className={styles.essentialField}>
            <span className={styles.essentialCopy}>
              <span>Essential step</span>
              <span className={styles.helper}>
                Include this step on a lighter-energy day.
              </span>
            </span>
            <input
              className={styles.switchInput}
              type="checkbox"
              role="switch"
              checked={isEssential}
              disabled={isSaving}
              onChange={(event) => {
                setIsEssential(event.target.checked);
                clearErrors();
              }}
              aria-label="Mark this as an essential step"
            />
            <span className={styles.switchTrack} aria-hidden="true">
              <span />
            </span>
          </label>

          {(validationError || actionError) && (
            <p className={styles.error} id="editor-error" role="alert">
              {validationError || actionError}
            </p>
          )}

          <div className={styles.formActions}>
            <button
              className={styles.saveButton}
              type="submit"
              disabled={isSaving}
            >
              {isSaving ? "Saving…" : task ? "Save changes" : "Add step"}
            </button>
            <button
              className={styles.cancelButton}
              type="button"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
