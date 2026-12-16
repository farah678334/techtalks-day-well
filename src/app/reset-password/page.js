"use client";

import Link from "next/link";
import { useState } from "react";
import AuthPageShell from "../../components/auth/AuthPageShell";
import { useAuth } from "../../components/auth/AuthProvider";
import { createClient } from "../../lib/supabase/client";
import styles from "../signup/Signup.module.css";

function getPasswordProblem(password) {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Add at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Add at least one lowercase letter.";
  if (!/\d/.test(password)) return "Add at least one number.";
  return "";
}

export default function ResetPasswordPage() {
  const { user, isLoading } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const problem = getPasswordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don’t match.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(
          updateError.message ||
          "We couldn’t update your password. Please try again."
        );
        return;
      }

      await supabase.auth.signOut();
      setIsDone(true);
    } catch {
      setError("We couldn’t update your password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  let content;

  if (isDone) {
    content = (
      <div className={styles.stepPanel}>
        <header className={styles.intro}>
          <h1 className={styles.heading} id="reset-password-heading">
            Password updated
          </h1>
          <p className={styles.description}>
            Your password has been changed. You can sign in with it now.
          </p>
        </header>
        <p className={styles.signinPrompt}>
          <Link href="/signin">Go to sign in</Link>
        </p>
      </div>
    );
  } else if (isLoading) {
    content = (
      <div className={styles.stepPanel}>
        <h1 className={styles.heading} id="reset-password-heading">
          Checking your reset link…
        </h1>
      </div>
    );
  } else if (!user) {
    content = (
      <div className={styles.stepPanel}>
        <header className={styles.intro}>
          <h1 className={styles.heading} id="reset-password-heading">
            This link is not valid
          </h1>
          <p className={styles.description}>
            The reset link is invalid or has expired. Please request a new one.
          </p>
        </header>
        <p className={styles.signinPrompt}>
          <Link href="/forgot-password">Request a new link</Link>
        </p>
      </div>
    );
  } else {
    content = (
      <div className={styles.stepPanel}>
        <header className={styles.intro}>
          <h1 className={styles.heading} id="reset-password-heading">
            Choose a new password
          </h1>
          <p className={styles.description}>
            Use at least 8 characters, with an uppercase letter, a lowercase
            letter and a number.
          </p>
        </header>

        <form
          className={styles.form}
          method="post"
          noValidate
          onSubmit={handleSubmit}
        >
          <div className={styles.field}>
            <label className={styles.label} htmlFor="new-password">
              New password
            </label>
            <input
              autoComplete="new-password"
              className={styles.input}
              id="new-password"
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              type="password"
              value={password}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="confirm-new-password">
              Confirm new password
            </label>
            <input
              autoComplete="new-password"
              className={styles.input}
              id="confirm-new-password"
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setError("");
              }}
              type="password"
              value={confirmPassword}
            />
          </div>

          {error && (
            <p className={styles.fieldError} role="alert">
              {error}
            </p>
          )}

          <button
            className={styles.submitButton}
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving…" : "Save new password"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <AuthPageShell headingId="reset-password-heading">{content}</AuthPageShell>
  );
}
