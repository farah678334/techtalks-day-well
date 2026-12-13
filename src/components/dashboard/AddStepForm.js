"use client";

import { useState } from "react";
import styles from "./AddStepForm.module.css";

const CATEGORIES = ["Nutrition", "Movement", "Rest", "Personal"];

const TIME_SHORTCUTS = [
  { label: "Morning", value: "08:00" },
  { label: "Afternoon", value: "14:00" },
  { label: "Evening", value: "20:00" },
];

export default function AddStepForm({ onAdd }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Personal");
  const [time, setTime] = useState("");
  const [isEssential, setIsEssential] = useState(false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Write what you want to do.");
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      const ok = await onAdd({
        title: cleanTitle,
        category,
        time,
        isEssential,
      });

      if (ok) {
        setTitle("");
        setCategory("Personal");
        setTime("");
        setIsEssential(false);
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="add-step-title">
          What do you want to do?
        </label>
        <input
          id="add-step-title"
          className={styles.input}
          type="text"
          maxLength={100}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setError("");
          }}
          placeholder="For example: Drink a glass of water"
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <span className={styles.label} id="add-step-category-label">
          Type
        </span>
        <div
          className={styles.buttonRow}
          role="group"
          aria-labelledby="add-step-category-label"
        >
          {CATEGORIES.map((name) => (
            <button
              key={name}
              type="button"
              className={
                category === name ? styles.chipActive : styles.chip
              }
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.field}>
        <span className={styles.label} id="add-step-time-label">
          When during the day? (optional)
        </span>
        <div
          className={styles.buttonRow}
          role="group"
          aria-labelledby="add-step-time-label"
        >
          {TIME_SHORTCUTS.map((shortcut) => (
            <button
              key={shortcut.label}
              type="button"
              className={
                time === shortcut.value ? styles.chipActive : styles.chip
              }
              aria-pressed={time === shortcut.value}
              onClick={() => setTime(shortcut.value)}
            >
              {shortcut.label}
            </button>
          ))}
          <button
            type="button"
            className={time === "" ? styles.chipActive : styles.chip}
            aria-pressed={time === ""}
            onClick={() => setTime("")}
          >
            No time
          </button>
        </div>
        <label className={styles.timeLabel} htmlFor="add-step-time">
          Or choose an exact time
        </label>
        <input
          id="add-step-time"
          className={styles.timeInput}
          type="time"
          value={time}
          onChange={(event) => setTime(event.target.value)}
        />
      </div>

      <div className={styles.essentialRow}>
        <input
          id="add-step-essential"
          className={styles.checkbox}
          type="checkbox"
          checked={isEssential}
          onChange={(event) => setIsEssential(event.target.checked)}
        />
        <label className={styles.essentialLabel} htmlFor="add-step-essential">
          <span className={styles.essentialTitle}>Essential</span>
          <span className={styles.helper}>
            Essential steps stay visible on low-energy days.
          </span>
        </label>
      </div>

      <button className={styles.submit} type="submit" disabled={isSaving}>
        {isSaving ? "Adding…" : "Add step"}
      </button>
    </form>
  );
}