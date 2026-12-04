"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import styles from "../signup/Signup.module.css";

export default function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";

  return <ResetPasswordFields key={initialEmail} initialEmail={initialEmail} />;
}

function ResetPasswordFields({ initialEmail }) {
  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const emailInputRef = useRef(null);

  const signInHref = email.trim()
    ? `/signin?email=${encodeURIComponent(email.trim())}`
    : "/signin";

  function handleEmailChange(event) {
    setEmail(event.target.value);
    setEmailError("");
    setIsSubmitted(false);
  }

  function handleSubmit(event) {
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
    setIsSubmitted(true);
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

      <form className={styles.form} noValidate onSubmit={handleSubmit}>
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

        <button className={styles.submitButton} type="submit">
          Continue
        </button>
      </form>

      {isSubmitted && (
        <div
          className={`${styles.demoNotice} ${styles.resetConfirmation}`}
          role="status"
        >
          <p>
            If an account exists with this email, you’ll receive instructions to
            reset your password.
          </p>
          <p className={styles.demoMessage}>
            Frontend-only simulation: no email was sent.
          </p>
        </div>
      )}

      <p className={styles.signinPrompt}>
        <Link href={signInHref}>Back to sign in</Link>
      </p>
    </div>
  );
}
