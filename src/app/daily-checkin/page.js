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

const ENERGY_OPTIONS = [
  { value: 1, label: "Low" },
  { value: 2, label: "Okay" },
  { value: 3, label: "Good" },
];

function todayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
  const [energyLevel, setEnergyLevel] = useState(null);
  const [notes, setNotes] = useState("");
  const [savedLogs, setSavedLogs] = useState([]);
  const [selectedSymptomIds, setSelectedSymptomIds] = useState(
    () => new Set()
  );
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
        setEnergyLevel(checkin?.energy_level ?? null);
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

  function handleEnergyChange(value) {
    setEnergyLevel(value);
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
    if (savingRef.current || energyLevel === null || !date) return;

    savingRef.current = true;
    setIsSaving(true);
    setSaveError("");
    setSuccessMessage("");

    try {
      const checkin = await saveDailyCheckin({
        checkin_date: date,
        energy_level: energyLevel,
        notes: notes.trim() || null,
      });

      setEnergyLevel(checkin.energy_level);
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

  const savedSymptomIds = new Set(
    savedLogs.map((log) => log.symptom_id)
  );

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
            <section className={styles.card} aria-labelledby="energy-title">
              <fieldset className={styles.fieldset}>
                <legend className={styles.sectionHeading} id="energy-title">
                  How is your energy today?
                </legend>
                <div className={styles.energyOptions}>
                  {ENERGY_OPTIONS.map((option) => (
                    <label
                      className={styles.energyOption}
                      key={option.value}
                    >
                      <input
                        checked={energyLevel === option.value}
                        className={styles.energyInput}
                        disabled={isSaving}
                        name="energy-level"
                        type="radio"
                        value={option.value}
                        onChange={() => handleEnergyChange(option.value)}
                      />
                      <span className={styles.energyValue}>{option.value}</span>
                      <span className={styles.energyLabel}>{option.label}</span>
                    </label>
                  ))}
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
                <ul className={styles.symptomList}>
                  {symptoms.map((symptom) => {
                    const selected = selectedSymptomIds.has(symptom.id);
                    const saved = savedSymptomIds.has(symptom.id);
                    const inputId = `symptom-${symptom.id}`;

                    return (
                      <li className={styles.symptomItem} key={symptom.id}>
                        <label
                          className={styles.symptomLabel}
                          htmlFor={inputId}
                        >
                          <input
                            checked={selected}
                            className={styles.checkbox}
                            disabled={isSaving}
                            id={inputId}
                            type="checkbox"
                            onChange={(event) =>
                              handleSymptomChange(
                                symptom.id,
                                event.target.checked
                              )
                            }
                          />
                          <span>{symptom.name}</span>
                        
                        </label>
                      </li>
                    );
                  })}
                </ul>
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
                disabled={isSaving || energyLevel === null}
              >
                {isSaving ? "Saving…" : "Save Check-in"}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </main>
  );
}
