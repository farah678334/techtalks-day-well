"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import styles from "../signup/Signup.module.css";

export default function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";

  return <ResetPasswordFields key={initialEmail} initialEmail={initialEmail} />;
}

function ResetPasswordFields({ initialEmail }) {
  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState("");
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("status");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const emailInputRef = useRef(null);

  const signInHref = email.trim()
    ? `/signin?email=${encodeURIComponent(email.trim())}`
    : "/signin";

  function handleEmailChange(event) {
    setEmail(event.target.value);
    setEmailError("");
    setStatus("");
    setStatusType("status");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setEmailError("Enter your email address.");
      emailInputRef.current?.focus();
      return;
    }

    if (emailInputRef.current?.validity.typeMismatch) {
      setEmailError("Enter a valid email address.");
      emailInputRef.current.focus();
      return;
    }

    setEmail(normalizedEmail);
    setEmailError("");
    setStatus("");
    setStatusType("status");
    setIsSubmitting(true);

    try {
      const redirectTo =
        process.env.NEXT_PUBLIC_AUTH_REDIRECT_URL ||
        (process.env.NEXT_PUBLIC_SITE_URL
          ? new URL(
              "/forgot-password",
              process.env.NEXT_PUBLIC_SITE_URL
            ).toString()
          : undefined);
      const options = redirectTo ? { redirectTo } : undefined;
      const { error } = await createClient().auth.resetPasswordForEmail(
        normalizedEmail,
        options
      );

      if (error) {
        setStatus(
          error.message
            ? `Unable to send reset instructions: ${error.message}`
            : "Unable to send reset instructions. Please try again."
        );
        setStatusType("error");
        return;
      }

      setStatus(
        "If an account exists with this email, you’ll receive instructions to reset your password."
      );
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
            ? `Unable to send reset instructions: ${error.message}`
            : "Unable to send reset instructions. Please try again."
          : "Unable to send reset instructions. Please try again."
      );
      setStatusType("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.stepPanel}>
      <header className={styles.intro}>
        <h1 className={styles.heading} id="forgot-password-heading">
          Reset your password
        </h1>
        <p className={styles.description}>
          Enter the email address associated with your account, and we’ll help
          you reset your password.
        </p>
      </header>

      <form
        className={styles.form}
        noValidate
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
      >
        <div className={styles.field}>
          <label className={styles.label} htmlFor="reset-email">
            Email address
          </label>
          <input
            aria-describedby={emailError ? "reset-email-error" : undefined}
            aria-invalid={Boolean(emailError)}
            autoComplete="email"
            className={
              emailError
                ? `${styles.input} ${styles.inputInvalid}`
                : styles.input
            }
            id="reset-email"
            inputMode="email"
            name="email"
            onChange={handleEmailChange}
            placeholder="Enter your email"
            ref={emailInputRef}
            required
            type="email"
            value={email}
          />
          {emailError && (
            <p className={styles.fieldError} id="reset-email-error" role="alert">
              {emailError}
            </p>
          )}
        </div>

        <button
          className={styles.submitButton}
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending…" : "Continue"}
        </button>
      </form>

      {status && (
        <div
          className={`${styles.demoNotice} ${styles.resetConfirmation}`}
          role={statusType === "error" ? "alert" : "status"}
        >
          <p>{status}</p>
        </div>
      )}

      <p className={styles.signinPrompt}>
        <Link href={signInHref}>Back to sign in</Link>
      </p>
    </div>
  );
}
