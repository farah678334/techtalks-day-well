"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeartPulse } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  addCustomCondition,
  addUserCondition,
  getConditions,
  getCustomConditions,
  getUserConditions,
  removeCustomCondition,
  removeUserCondition,
} from "@/services/conditions";
import styles from "./page.module.css";
const INITIAL_VISIBLE = 6;

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : "Please try again.";
}

export default function HealthConditionsPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id;
  const [conditions, setConditions] = useState([]);
  const [selectedConditionIds, setSelectedConditionIds] = useState(
    () => new Set()
  );
  const [customConditions, setCustomConditions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [customConditionName, setCustomConditionName] = useState("");
  const [pendingConditionIds, setPendingConditionIds] = useState(
    () => new Set()
  );
  const [pendingCustomIds, setPendingCustomIds] = useState(() => new Set());
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const [showAllConditions, setShowAllConditions] = useState(false);
  const pendingConditionIdsRef = useRef(new Set());
  const pendingCustomIdsRef = useRef(new Set());
  const addingCustomRef = useRef(false);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!userId) {
      router.replace("/signin");
      return;
    }

    let active = true;

    async function loadConditions() {
      try {
        const [availableConditions, selectedConditions, custom] =
          await Promise.all([
            getConditions(),
            getUserConditions(),
            getCustomConditions(),
          ]);

        if (!active) return;
        setConditions(availableConditions);
        setSelectedConditionIds(
          new Set(selectedConditions.map((condition) => condition.condition_id))
        );
        setCustomConditions(custom);
        setLoadError("");
      } catch (error) {
        if (active) {
          setLoadError(
            `Your health conditions couldn’t be loaded. ${getErrorMessage(error)}`
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadConditions();

    return () => {
      active = false;
    };
  }, [isAuthLoading, userId, router, reloadCount]);

  async function handleConditionChange(condition, checked) {
    const conditionId = condition.id;
    if (pendingConditionIdsRef.current.has(conditionId)) return;
    if (selectedConditionIds.has(conditionId) === checked) return;

    pendingConditionIdsRef.current.add(conditionId);
    setPendingConditionIds((current) => new Set(current).add(conditionId));
    setActionError("");

    try {
      const savedCondition = checked
        ? await addUserCondition(conditionId)
        : await removeUserCondition(conditionId);

      if (savedCondition.condition_id !== conditionId) {
        throw new Error("The saved condition did not match your selection.");
      }

      setSelectedConditionIds((current) => {
        const next = new Set(current);
        if (checked) next.add(conditionId);
        else next.delete(conditionId);
        return next;
      });
    } catch (error) {
      setActionError(
        `“${condition.name}” was not ${checked ? "added" : "removed"
        }. ${getErrorMessage(error)}`
      );
    } finally {
      pendingConditionIdsRef.current.delete(conditionId);
      setPendingConditionIds((current) => {
        const next = new Set(current);
        next.delete(conditionId);
        return next;
      });
    }
  }

  async function handleAddCustomCondition(event) {
    event.preventDefault();
    const conditionName = customConditionName.trim();
    if (!conditionName || addingCustomRef.current) return;

    addingCustomRef.current = true;
    setIsAddingCustom(true);
    setActionError("");

    try {
      const savedCondition = await addCustomCondition(conditionName);
      setCustomConditions((current) =>
        [...current.filter((condition) => condition.id !== savedCondition.id), savedCondition]
          .sort((first, second) =>
            first.condition_name.localeCompare(second.condition_name)
          )
      );
      setCustomConditionName("");
    } catch (error) {
      setActionError(
        `The custom condition was not added. ${getErrorMessage(error)}`
      );
    } finally {
      addingCustomRef.current = false;
      setIsAddingCustom(false);
    }
  }

  async function handleRemoveCustomCondition(condition) {
    if (pendingCustomIdsRef.current.has(condition.id)) return;

    pendingCustomIdsRef.current.add(condition.id);
    setPendingCustomIds((current) => new Set(current).add(condition.id));
    setActionError("");

    try {
      const removedCondition = await removeCustomCondition(condition.id);
      if (removedCondition.id !== condition.id) {
        throw new Error("The removed condition did not match your selection.");
      }
      setCustomConditions((current) =>
        current.filter((item) => item.id !== condition.id)
      );
    } catch (error) {
      setActionError(
        `“${condition.condition_name}” was not removed. ${getErrorMessage(error)}`
      );
    } finally {
      pendingCustomIdsRef.current.delete(condition.id);
      setPendingCustomIds((current) => {
        const next = new Set(current);
        next.delete(condition.id);
        return next;
      });
    }
  }
  const visibleConditions = showAllConditions
    ? conditions
    : conditions.filter(
      (condition, index) =>
        index < INITIAL_VISIBLE || selectedConditionIds.has(condition.id)
    );

  function retryLoad() {
    setIsLoading(true);
    setLoadError("");
    setReloadCount((current) => current + 1);
  }

  return (
    <>
      <main className={styles.main} id="main-content">
        <div className={styles.content}>
          <header className={styles.pageIntro}>
            <div className={styles.headingRow}>
              <span className={styles.headingIcon}>
                <HeartPulse aria-hidden="true" size={26} />
              </span>
              <div>
                <p className={styles.eyebrow}>My Health</p>
                <h1 className={styles.heading}>Health Conditions</h1>
              </div>
            </div>
            <p className={styles.introText}>
              Select the conditions that are part of your health journey.
            </p>
          </header>
          <p className={styles.medicalNotice}>
            <HeartPulse aria-hidden="true" size={18} />
            Day Well is a lifestyle organization tool, not medical advice.
          </p>

          {(loadError || actionError) && (
            <div className={styles.errorNotice} role="alert">
              <p>{loadError || actionError}</p>
              {loadError && (
                <button
                  className={styles.retryButton}
                  type="button"
                  onClick={retryLoad}
                  disabled={isLoading}
                >
                  Try again
                </button>
              )}
            </div>
          )}

          {isLoading ? (
            <p className={styles.loading} role="status">
              Loading your health conditions…
            </p>
          ) : !loadError ? (
            <>
              <section className={styles.card} aria-labelledby="ready-made-title">
                <div className={styles.sectionIntro}>
                  <h2 className={styles.sectionHeading} id="ready-made-title">
                    Ready-made conditions
                  </h2>

                </div>

                {conditions.length > 0 ? (
                  <ul className={styles.conditionList}>
                    {visibleConditions.map((condition) => {
                      const selected = selectedConditionIds.has(condition.id);
                      const pending = pendingConditionIds.has(condition.id);
                      const checkboxId = `condition-${condition.id}`;

                      return (
                        <li className={styles.conditionRow} key={condition.id}>
                          <label
                            className={styles.conditionLabel}
                            htmlFor={checkboxId}
                          >
                            <input
                              checked={selected}
                              className={styles.checkbox}
                              disabled={pending}
                              id={checkboxId}
                              type="checkbox"
                              onChange={(event) =>
                                void handleConditionChange(
                                  condition,
                                  event.target.checked
                                )
                              }
                            />
                            <span className={styles.conditionCopy}>
                              <span className={styles.conditionName}>
                                {condition.name}
                              </span>
                              {condition.description && (
                                <span className={styles.conditionDescription}>
                                  {condition.description}
                                </span>
                              )}
                            </span>
                            {pending && (
                              <span className={styles.savingLabel}>
                                Saving…
                              </span>
                            )}
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={styles.emptyState}>
                    No ready-made conditions are available right now.
                  </p>
                )}

                {conditions.length > INITIAL_VISIBLE && (
                  <button
                    className={styles.showAllButton}
                    type="button"
                    onClick={() => setShowAllConditions((current) => !current)}
                  >
                    {showAllConditions
                      ? "Show fewer"
                      : `Show all ${conditions.length} conditions`}
                  </button>
                )}
              </section>

              <section
                className={styles.card}
                aria-labelledby="custom-conditions-title"
              >
                <div className={styles.sectionIntro}>
                  <h2
                    className={styles.sectionHeading}
                    id="custom-conditions-title"
                  >
                    Your custom conditions
                  </h2>

                </div>

                <form
                  className={styles.customForm}
                  onSubmit={handleAddCustomCondition}
                >
                  <label className={styles.inputLabel} htmlFor="custom-condition">
                    Add a custom condition
                  </label>
                  <div className={styles.customFormRow}>
                    <input
                      autoComplete="off"
                      className={styles.textInput}
                      disabled={isAddingCustom}
                      id="custom-condition"
                      maxLength={100}
                      onChange={(event) =>
                        setCustomConditionName(event.target.value)
                      }
                      placeholder="Enter a condition name"
                      value={customConditionName}
                    />
                    <button
                      className={styles.addButton}
                      type="submit"
                      disabled={!customConditionName.trim() || isAddingCustom}
                    >
                      {isAddingCustom ? "Adding…" : "Add condition"}
                    </button>
                  </div>
                </form>

                {customConditions.length > 0 ? (
                  <ul className={styles.customList}>
                    {customConditions.map((condition) => {
                      const pending = pendingCustomIds.has(condition.id);

                      return (
                        <li className={styles.customRow} key={condition.id}>
                          <span>{condition.condition_name}</span>
                          <button
                            aria-label={`Remove ${condition.condition_name}`}
                            className={styles.removeButton}
                            type="button"
                            disabled={pending}
                            onClick={() =>
                              void handleRemoveCustomCondition(condition)
                            }
                          >
                            {pending ? "Removing…" : "Remove"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className={styles.emptyState}>

                  </p>
                )}
              </section>

              {selectedConditionIds.size > 0 && (
                <div className={styles.continueRow}>
                  <Link className={styles.continueButton} href="/dashboard">
                    Continue to your profile
                  </Link>
                </div>
              )}
            </>
          ) : null}
        </div>
      </main>
    </>
  );
}
