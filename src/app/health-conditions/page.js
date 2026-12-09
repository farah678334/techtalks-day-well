"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  addUserCondition,
  getConditions,
  getUserConditions,
  removeUserCondition,
} from "@/services/conditions";
import styles from "./page.module.css";

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Please try again.";
}

export default function HealthConditionsPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id;
  const [conditions, setConditions] = useState([]);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const pendingIdsRef = useRef(new Set());

  useEffect(() => {
    if (isAuthLoading) return;
    if (!userId) {
      router.replace("/signin");
      return;
    }

    let active = true;

    async function loadConditions() {
      setIsLoading(true);
      setLoadError("");

      try {
        const [available, selected] = await Promise.all([
          getConditions(),
          getUserConditions(),
        ]);
        if (!active) return;
        setConditions(available);
        setSelectedIds(new Set(selected.map((condition) => condition.condition_id)));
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
  }, [isAuthLoading, userId, router, loadAttempt]);

  async function handleConditionChange(condition, checked) {
    if (pendingIdsRef.current.has(condition.id)) return;

    pendingIdsRef.current.add(condition.id);
    setPendingIds((current) => new Set(current).add(condition.id));
    setActionError("");

    try {
      const saved = checked
        ? await addUserCondition(condition.id)
        : await removeUserCondition(condition.id);

      if (saved.condition_id !== condition.id) {
        throw new Error("The saved condition did not match your selection.");
      }

      setSelectedIds((current) => {
        const next = new Set(current);
        if (checked) next.add(condition.id);
        else next.delete(condition.id);
        return next;
      });
    } catch (error) {
      setActionError(
        `“${condition.name}” was not ${
          checked ? "added" : "removed"
        }. ${getErrorMessage(error)}`
      );
    } finally {
      pendingIdsRef.current.delete(condition.id);
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(condition.id);
        return next;
      });
    }
  }

  function retryLoad() {
    setIsLoading(true);
    setLoadAttempt((current) => current + 1);
  }

  return (
    <main className={styles.main} id="main-content">
      <div className={styles.content}>
        <header className={styles.pageIntro}>
          
          <h1 className={styles.heading}>Health Conditions</h1>
          <p className={styles.introText}>
            Select the conditions that are part of your health journey.
          </p>
        </header>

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
            <section className={styles.card} aria-labelledby="conditions-title">
              <h2 className={styles.sectionHeading} id="conditions-title">
                Available conditions
              </h2>
              {conditions.length > 0 ? (
                <ul className={styles.conditionList}>
                  {conditions.map((condition) => {
                    const selected = selectedIds.has(condition.id);
                    const pending = pendingIds.has(condition.id);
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
                            <span className={styles.savingLabel}>Saving…</span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className={styles.emptyState}>
                  No conditions are available right now.
                </p>
              )}
            </section>

            {selectedIds.size > 0 && (
              <div className={styles.continueRow}>
                <Link className={styles.continueButton} href="/dashboard">
                  Check your profile
                </Link>
              </div>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
