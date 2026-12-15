"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { applyTheme } from "@/lib/theme";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  getProfile,
  updateProfile,
} from "@/services/profile";
import styles from "./page.module.css";
import DeleteAccountSection from "./DeleteAccountSection";
import profileStyles from "@/components/ProfilePlaceholder.module.css";

const GENDER_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

const THEME_OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Please try again.";
}

export default function SettingsPage() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id;
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [theme, setTheme] = useState("light");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const savingRef = useRef(false);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!userId) {
      router.replace("/signin");
      return;
    }

    let active = true;

    async function loadProfile() {
      setIsLoading(true);
      setLoadError("");

      try {
        const profile = await getProfile();
        if (!active) return;
        setFirstName(profile.first_name);
        setLastName(profile.last_name);
        setAge(profile.age === null ? "" : String(profile.age));
        setGender(profile.gender ?? "");
        setTheme(profile.theme);
      } catch (error) {
        if (active) {
          setLoadError(
            `Your profile couldn’t be loaded. ${getErrorMessage(error)}`
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [isAuthLoading, userId, router, loadAttempt]);

  function handleChange(setValue, value) {
    setValue(value);
    setSaveError("");
    setSuccessMessage("");
  }

   async function handleSubmit(event) {
    event.preventDefault();
    if (savingRef.current) return;

    const cleanFirstName = firstName.trim();
    const cleanLastName = lastName.trim();

    if (!cleanFirstName || !cleanLastName) {
      setSaveError("Enter your first name and last name.");
      setSuccessMessage("");
      return;
    }

    let ageValue = null;
    if (age.trim() !== "") {
      ageValue = Number(age);
      if (!Number.isInteger(ageValue) || ageValue < 1 || ageValue > 120) {
        setSaveError("Age must be a whole number from 1 to 120.");
        setSuccessMessage("");
        return;
      }
    }

    const changes = {
      first_name: cleanFirstName,
      last_name: cleanLastName,
      age: ageValue,
      gender: gender || null,
      theme,
    };

    savingRef.current = true;
    setIsSaving(true);
    setSaveError("");
    setSuccessMessage("");

    try {
      const saved = await updateProfile(changes);
      setFirstName(saved.first_name);
      setLastName(saved.last_name);
      setAge(saved.age === null ? "" : String(saved.age));
      setGender(saved.gender ?? "");
      setTheme(saved.theme);
      applyTheme(saved.theme);
      setSuccessMessage("Your profile has been updated.");
      window.dispatchEvent(new Event("daywell-profile-updated"));
    } catch (error) {
      setSaveError(
        `Your profile couldn’t be saved. ${getErrorMessage(error)}`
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

  return (
    <main className={profileStyles.main} id="main-content">
      <section
        className={`${profileStyles.card} ${styles.card}`}
        aria-labelledby="settings-title"
      >
        <span className={profileStyles.eyebrow}>Daywell</span>
        <h1 className={profileStyles.title} id="settings-title">
          Settings
        </h1>
       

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
            Loading your profile…
          </p>
        ) : !loadError ? (
          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="first-name">
                First name
              </label>
              <input
                autoComplete="given-name"
                className={styles.input}
                disabled={isSaving}
                id="first-name"
                maxLength={50}
                name="first_name"
                onChange={(event) =>
                  handleChange(setFirstName, event.target.value)
                }
                required
                value={firstName}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="last-name">
                Last name
              </label>
              <input
                autoComplete="family-name"
                className={styles.input}
                disabled={isSaving}
                id="last-name"
                maxLength={50}
                name="last_name"
                onChange={(event) =>
                  handleChange(setLastName, event.target.value)
                }
                required
                value={lastName}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="age">
                Age
              </label>
              <input
                className={styles.input}
                disabled={isSaving}
                id="age"
                inputMode="numeric"
                max={120}
                min={1}
                name="age"
                onChange={(event) => handleChange(setAge, event.target.value)}
                type="number"
                value={age}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="gender">
                Gender
              </label>
              <select
                className={styles.input}
                disabled={isSaving}
                id="gender"
                name="gender"
                onChange={(event) =>
                  handleChange(setGender, event.target.value)
                }
                value={gender}
              >
                <option value="">Not set</option>
                {GENDER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className={styles.fieldset}>
              <legend className={styles.label}>Appearance</legend>
              <div className={styles.themeOptions}>
                {THEME_OPTIONS.map((option) => (
                  <label className={styles.themeOption} key={option.value}>
                    <input
                      checked={theme === option.value}
                      className={styles.themeInput}
                      disabled={isSaving}
                      name="theme"
                      onChange={() => handleChange(setTheme, option.value)}
                      type="radio"
                      value={option.value}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
              <p className={styles.helper}>
                Your choice is saved and used on every page.
              </p>
            </fieldset>

            <button
              className={styles.saveButton}
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Saving…" : "Save changes"}
            </button>
          </form>
        ) : null}
        <DeleteAccountSection />
      </section>
    </main>
  );
}