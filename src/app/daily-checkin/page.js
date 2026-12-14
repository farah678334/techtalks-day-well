"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  addSymptomLog,
  getDailyCheckins,
  getSymptomLogs,
  getSymptoms,
  removeSymptomLog,
  saveDailyCheckin,
} from "@/services/dailyCheckins";
import styles from "./page.module.css";

const MOOD_OPTIONS = [
  { value: 1, emoji: "😞", label: "Very low" },
  { value: 2, emoji: "🙁", label: "Low" },
  { value: 3, emoji: "😐", label: "Okay" },
  { value: 4, emoji: "🙂", label: "Good" },
  { value: 5, emoji: "😄", label: "Great" },
];

const MOOD_TAGS = [
  "Calm",
  "Happy",
  "Grateful",
  "Hopeful",
  "Focused",
  "Tired",
  "Anxious",
  "Stressed",
  "Sad",
  "Irritable",
];

const COMMON_SYMPTOMS = [
  "Fatigue",
  "Headache",
  "Anxiety",
  "Nausea",
  "Poor sleep",
  "Brain fog",
];

function dateToString(value) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayString() {
  return dateToString(new Date());
}

function lastSevenDays() {
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    days.push({
      date: dateToString(day),
      label: day.toLocaleDateString("en-US", { weekday: "short" }),
    });
  }
  return days;
}

async function fetchRecentCheckins() {
  const days = lastSevenDays();
  const from = days[0].date;
  const to = days[days.length - 1].date;
  const response = await fetch(
    `/api/daily-checkins?from=${from}&to=${to}`,
    { credentials: "same-origin", cache: "no-store" }
  );
  const result = await response.json();
  if (!response.ok || !Array.isArray(result?.data)) {
    throw new Error("Your last 7 days couldn’t be loaded.");
  }
  const checkinByDate = new Map(
    result.data.map((item) => [item.checkin_date, item])
  );
  return days.map((day) => {
    const checkin = checkinByDate.get(day.date) ?? null;
    return {
      ...day,
      checkin,
      mood: checkin?.mood_level ?? null,
    };
  });
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Please try again.";
}

export default function DailyCheckinPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id;
  const [date, setDate] = useState("");
  const [symptoms, setSymptoms] = useState([]);
  const [moodLevel, setMoodLevel] = useState(null);
  const [moodTags, setMoodTags] = useState([]);
  const [notes, setNotes] = useState("");
  const [savedLogs, setSavedLogs] = useState([]);
  const [selectedSymptomIds, setSelectedSymptomIds] = useState(
    () => new Set()
  );
  const [showAllSymptoms, setShowAllSymptoms] = useState(false);
  const [recentDays, setRecentDays] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [dayLogs, setDayLogs] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) setDate(todayString());
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (isAuthLoading || !date) return;
    if (!userId) {
      router.replace("/signin");
      return;
    }

    let active = true;

    async function loadCheckin() {
      setIsLoading(true);
      setLoadError("");

      try {
        const [checkins, availableSymptoms] = await Promise.all([
          getDailyCheckins(date),
          getSymptoms(),
        ]);

        if (checkins.length > 1) {
          throw new Error("More than one check-in was returned for today.");
        }

        const checkin = checkins[0] ?? null;
        const logs = checkin ? await getSymptomLogs(checkin.id) : [];

        if (!active) return;
        setSymptoms(availableSymptoms);
        setMoodLevel(checkin?.mood_level ?? null);
        setMoodTags(checkin?.mood_tags ?? []);
        setNotes(checkin?.notes ?? "");
        setSavedLogs(logs);
        setSelectedSymptomIds(new Set(logs.map((log) => log.symptom_id)));
      } catch (error) {
        if (active) {
          setLoadError(
            `Your check-in couldn’t be loaded. ${getErrorMessage(error)}`
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadCheckin();

    return () => {
      active = false;
    };
  }, [date, isAuthLoading, userId, router, loadAttempt]);

  async function handleDayClick(day) {
    if (selectedDate === day.date) {
      setSelectedDate(null);
      return;
    }
    setSelectedDate(day.date);

    const checkinId = day.checkin?.id;
    if (!checkinId || dayLogs[checkinId]) return;

    setDayLogs((current) => ({ ...current, [checkinId]: { status: "loading" } }));
    try {
      const logs = await getSymptomLogs(checkinId);
      setDayLogs((current) => ({
        ...current,
        [checkinId]: { status: "ready", logs },
      }));
    } catch {
      setDayLogs((current) => ({
        ...current,
        [checkinId]: { status: "error" },
      }));
    }
  }

  async function refreshRecent() {
    setDayLogs({});
    try {
      setRecentDays(await fetchRecentCheckins());
    } catch {
      setRecentDays([]);
    }
  }

  useEffect(() => {
    if (isAuthLoading || !userId || !date) return;
    let active = true;
    fetchRecentCheckins()
      .then((days) => {
        if (active) setRecentDays(days);
      })
      .catch(() => {
        if (active) setRecentDays([]);
      });
    return () => {
      active = false;
    };
  }, [date, isAuthLoading, userId]);

  function handleMoodChange(value) {
    setMoodLevel(value);
    setSaveError("");
    setSuccessMessage("");
  }

  function handleTagToggle(tag) {
    setMoodTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag]
    );
    setSaveError("");
    setSuccessMessage("");
  }

  function handleSymptomChange(symptomId, checked) {
    setSelectedSymptomIds((current) => {
      const next = new Set(current);
      if (checked) next.add(symptomId);
      else next.delete(symptomId);
      return next;
    });
    setSaveError("");
    setSuccessMessage("");
  }

  async function handleSave(event) {
    event.preventDefault();
    if (savingRef.current || moodLevel === null || !date) return;

    savingRef.current = true;
    setIsSaving(true);
    setSaveError("");
    setSuccessMessage("");

    try {
      const checkin = await saveDailyCheckin({
        checkin_date: date,
        mood_level: moodLevel,
        mood_tags: moodTags,
        notes: notes.trim() || null,
      });

      setMoodLevel(checkin.mood_level ?? null);
      setMoodTags(checkin.mood_tags ?? []);
      setNotes(checkin.notes ?? "");

      const logsBySymptom = new Map(
        savedLogs.map((log) => [log.symptom_id, log])
      );
      const additions = [...selectedSymptomIds].filter(
        (symptomId) => !logsBySymptom.has(symptomId)
      );
      const removals = savedLogs.filter(
        (log) => !selectedSymptomIds.has(log.symptom_id)
      );
      const results = await Promise.all([
        ...additions.map(async (symptomId) => {
          try {
            const log = await addSymptomLog(checkin.id, symptomId);
            if (
              log.checkin_id !== checkin.id ||
              log.symptom_id !== symptomId
            ) {
              throw new Error("The saved symptom did not match your selection.");
            }
            return { type: "add", symptomId, log };
          } catch (error) {
            return { type: "error", error };
          }
        }),
        ...removals.map(async (log) => {
          try {
            await removeSymptomLog(log.id);
            return { type: "remove", log };
          } catch (error) {
            return { type: "error", error };
          }
        }),
      ]);

      let nextLogs = [...savedLogs];
      const failures = [];
      for (const result of results) {
        if (result.type === "error") {
          failures.push(result.error);
        } else if (result.type === "add") {
          nextLogs = [
            ...nextLogs.filter(
              (log) => log.symptom_id !== result.symptomId
            ),
            result.log,
          ];
        } else {
          nextLogs = nextLogs.filter((log) => log.id !== result.log.id);
        }
      }

      setSavedLogs(nextLogs);

      if (failures.length > 0) {
        setSaveError(
          `Your check-in was saved, but ${failures.length} symptom ${
            failures.length === 1 ? "change couldn’t" : "changes couldn’t"
          } be saved. ${getErrorMessage(failures[0])} Check the unsaved indicators and try again.`
        );
      } else {
        setSuccessMessage("Your check-in has been saved.");
      }
      void refreshRecent();
    } catch (error) {
      setSaveError(
        `Your check-in couldn’t be saved. ${getErrorMessage(error)}`
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  function retryLoad() {
    setIsLoading(true);
    setLoadAttempt((current) => current + 1);
  }

  const visibleSymptoms = showAllSymptoms
    ? symptoms
    : symptoms.filter(
        (symptom) =>
          COMMON_SYMPTOMS.includes(symptom.name) ||
          selectedSymptomIds.has(symptom.id)
      );
  const hiddenCount = symptoms.length - visibleSymptoms.length;
  const symptomNames = new Map(
    symptoms.map((symptom) => [symptom.id, symptom.name])
  );
  const selectedDay =
    recentDays.find((day) => day.date === selectedDate) ?? null;
  const selectedCheckin = selectedDay?.checkin ?? null;
  const selectedMood = MOOD_OPTIONS.find(
    (item) => item.value === selectedDay?.mood
  );
  const selectedLogs = selectedCheckin ? dayLogs[selectedCheckin.id] : null;

  return (
    <main className={styles.main} id="main-content">
      <div className={styles.content}>
        <header className={styles.pageIntro}>
          <p className={styles.eyebrow}>Your daily check-in</p>
          <h1 className={styles.heading}>How are you feeling today?</h1>
          
        </header>

        {loadError && (
          <div className={styles.errorNotice} role="alert">
            <p>{loadError}</p>
            <button
              className={styles.retryButton}
              type="button"
              onClick={retryLoad}
              disabled={isLoading}
            >
              Try again
            </button>
          </div>
        )}

        {saveError && (
          <p className={styles.errorNotice} role="alert">
            {saveError}
          </p>
        )}

        {successMessage && (
          <p className={styles.successNotice} role="status">
            {successMessage}
          </p>
        )}

        {isLoading ? (
          <p className={styles.loading} role="status">
            Loading your daily check-in…
          </p>
        ) : !loadError ? (
          <form className={styles.form} onSubmit={handleSave}>
            <section className={styles.card} aria-labelledby="mood-title">
              <fieldset className={styles.fieldset}>
                <legend className={styles.sectionHeading} id="mood-title">
                  How is your mood today?
                </legend>
                <div className={styles.moodOptions}>
                  {MOOD_OPTIONS.map((option) => (
                    <label className={styles.moodOption} key={option.value}>
                      <input
                        checked={moodLevel === option.value}
                        className={styles.moodInput}
                        disabled={isSaving}
                        name="mood-level"
                        type="radio"
                        value={option.value}
                        onChange={() => handleMoodChange(option.value)}
                      />
                      <span className={styles.moodFace} aria-hidden="true">
                        {option.emoji}
                      </span>
                      <span className={styles.moodLabel}>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>

            <section className={styles.card} aria-labelledby="tags-title">
              <fieldset className={styles.fieldset}>
                <legend className={styles.sectionHeading} id="tags-title">
                  What describes it? (Optional)
                </legend>
                <div className={styles.tagList}>
                  {MOOD_TAGS.map((tag) => {
                    const selected = moodTags.includes(tag);

                    return (
                      <button
                        aria-pressed={selected}
                        className={
                          selected ? styles.tagSelected : styles.tag
                        }
                        disabled={isSaving}
                        key={tag}
                        onClick={() => handleTagToggle(tag)}
                        type="button"
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </section>

            <section className={styles.card} aria-labelledby="symptoms-title">
              <div className={styles.sectionIntro}>
                <h2 className={styles.sectionHeading} id="symptoms-title">
                  Symptoms
                </h2>
             
              </div>
              {symptoms.length > 0 ? (
                <>
                  <div className={styles.tagList}>
                    {visibleSymptoms.map((symptom) => {
                      const selected = selectedSymptomIds.has(symptom.id);

                      return (
                        <button
                          aria-pressed={selected}
                          className={
                            selected ? styles.tagSelected : styles.tag
                          }
                          disabled={isSaving}
                          key={symptom.id}
                          onClick={() =>
                            handleSymptomChange(symptom.id, !selected)
                          }
                          type="button"
                        >
                          {symptom.name}
                        </button>
                      );
                    })}
                  </div>
                  {(hiddenCount > 0 || showAllSymptoms) && (
                    <button
                      className={styles.showAllButton}
                      type="button"
                      onClick={() => setShowAllSymptoms((current) => !current)}
                    >
                      {showAllSymptoms
                        ? "Show fewer symptoms"
                        : "Show all symptoms"}
                    </button>
                  )}
                </>
              ) : (
                <p className={styles.emptyState}>
                  No symptoms are available right now.
                </p>
              )}
            </section>

            <section className={styles.card} aria-labelledby="notes-title">
              <label className={styles.notesLabel} htmlFor="checkin-notes">
                <span className={styles.sectionHeading} id="notes-title">
                  Anything else you’d like to note?
                </span>
              
              </label>
              <textarea
                className={styles.notesInput}
                disabled={isSaving}
                id="checkin-notes"
                maxLength={1000}
                onChange={(event) => {
                  setNotes(event.target.value);
                  setSaveError("");
                  setSuccessMessage("");
                }}
                placeholder="Add a note about how you’re feeling (Optional)…"
                rows={4}
                value={notes}
              />
            </section>

            <div className={styles.saveRow}>
              <button
                className={styles.saveButton}
                type="submit"
                disabled={isSaving || moodLevel === null}
              >
                {isSaving ? "Saving…" : "Save Check-in"}
              </button>
            </div>
          </form>
        ) : null}

        {recentDays.length > 0 && !loadError && (
          <section className={styles.card} aria-labelledby="recent-title">
            <h2 className={styles.sectionHeading} id="recent-title">
              Your last 7 days
            </h2>
            <ul className={styles.recentList}>
              {recentDays.map((day) => {
                const option = MOOD_OPTIONS.find(
                  (item) => item.value === day.mood
                );
                const isSelected = selectedDate === day.date;

                return (
                  <li key={day.date}>
                    <button
                      aria-pressed={isSelected}
                      className={
                        isSelected ? styles.recentDaySelected : styles.recentDay
                      }
                      onClick={() => void handleDayClick(day)}
                      type="button"
                    >
                      <span className={styles.recentFace}>
                        {option ? (
                          <span title={option.label}>{option.emoji}</span>
                        ) : (
                          <span className={styles.recentEmpty}>–</span>
                        )}
                      </span>
                      <span className={styles.recentLabel}>{day.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {selectedDay && (
              <div className={styles.recentDetail}>
                <p className={styles.detailDate}>
                  {new Date(`${selectedDay.date}T00:00:00`).toLocaleDateString(
                    "en-US",
                    { weekday: "long", month: "long", day: "numeric" }
                  )}
                </p>

                {!selectedCheckin ? (
                  <p className={styles.detailMuted}>
                    No check-in on this day.
                  </p>
                ) : (
                  <>
                    <p className={styles.detailMood}>
                      <span aria-hidden="true">{selectedMood?.emoji}</span>{" "}
                      {selectedMood?.label ?? "Mood not set"}
                    </p>

                    <p className={styles.detailLabel}>Mood tags</p>
                    {(selectedCheckin.mood_tags ?? []).length > 0 ? (
                      <div className={styles.detailChips}>
                        {selectedCheckin.mood_tags.map((tag) => (
                          <span className={styles.detailChipSelected} key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className={styles.detailMuted}>None</p>
                    )}

                    <p className={styles.detailLabel}>Symptoms</p>
                    {selectedLogs?.status === "error" ? (
                      <p className={styles.detailMuted}>
                        Symptoms couldn’t be loaded.
                      </p>
                    ) : selectedLogs?.status === "ready" ? (
                      selectedLogs.logs.length > 0 ? (
                        <div className={styles.detailChips}>
                          {selectedLogs.logs.map((log) => (
                            <span className={styles.detailChip} key={log.id}>
                              {symptomNames.get(log.symptom_id) ?? "Symptom"}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className={styles.detailMuted}>No symptoms</p>
                      )
                    ) : (
                      <p className={styles.detailMuted}>Loading…</p>
                    )}

                    <p className={styles.detailLabel}>Note</p>
                    {selectedCheckin.notes ? (
                      <p className={styles.detailNote}>{selectedCheckin.notes}</p>
                    ) : (
                      <p className={styles.detailMuted}>No note</p>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}