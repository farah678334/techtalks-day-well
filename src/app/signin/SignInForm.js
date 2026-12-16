"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import GoogleMark from "../../components/auth/GoogleMark";
import { createClient } from "../../lib/supabase/client";
import { getUserConditions } from "../../services/conditions";
import styles from "../signup/Signup.module.css";

export default function SignInForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";

  return <SignInFields key={initialEmail} initialEmail={initialEmail} />;
}

function SignInFields({ initialEmail }) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("status");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  const forgotPasswordHref = email.trim()
    ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
    : "/forgot-password";

  function handleEmailChange(event) {
    setEmail(event.target.value);
    setEmailError("");
    setStatus("");
    setStatusType("status");
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    setPasswordError("");
    setStatus("");
    setStatusType("status");
  }

  function handleGoogleSignIn() {
    setStatus("Google sign-in isn’t connected in this frontend-only demo.");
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

    if (!password) {
      setPasswordError("Enter your password.");
      passwordInputRef.current?.focus();
      return;
    }

    setEmail(normalizedEmail);
    setEmailError("");
    setPasswordError("");
    setStatus("");
    setStatusType("status");
    setIsSubmitting(true);

    try {
      const { data, error } = await createClient().auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        const message = error.message ?? "";
        if (
          error.code === "email_not_confirmed" ||
          /email not confirmed/i.test(message)
        ) {
          setStatus("Please confirm your email before signing in. Check your inbox.");
        } else if (
          error.code === "invalid_credentials" ||
          /invalid login credentials|invalid credentials/i.test(message)
        ) {
          setStatus("The email or password is incorrect.");
        } else {
          setStatus(message || "Unable to sign in. Please try again.");
        }
        setStatusType("error");
        return;
      }

      if (!data.session) {
        setStatus("No active session was returned. Please try signing in again.");
        setStatusType("error");
        return;
      }


      if (!data.session) {
        setStatus("No active session was returned. Please try signing in again.");
        setStatusType("error");
        return;
      }

      // The admin goes straight to the admin page.
      try {
        const adminResponse = await fetch("/api/admin/me");
        if (adminResponse.ok) {
          const adminBody = await adminResponse.json();
          if (adminBody?.data?.is_admin === true) {
            router.replace("/admin");
            router.refresh();
            return;
          }
        }
      } catch {
        // If this check fails we continue as a normal user.
      }

      let selectedConditions;

      try {
        selectedConditions = await getUserConditions();
      } catch (error) {
        setStatus(
          error instanceof Error
            ? `You’re signed in, but your health conditions couldn’t be loaded: ${error.message}`
            : "You’re signed in, but your health conditions couldn’t be loaded."
        );
        setStatusType("error");
        return;
      }

      router.replace(
        selectedConditions.length === 0 ? "/health-conditions" : "/dashboard"
      );
      router.refresh();
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message || "Unable to sign in. Please try again."
          : "Unable to sign in. Please try again."
      );
      setStatusType("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.stepPanel}>
      <header className={styles.intro}>
        <h1 className={styles.heading} id="signin-heading">
          Welcome back
        </h1>
        <p className={styles.description}>
          Sign in to continue with your daily routine.
        </p>
      </header>

      <button
        className={styles.googleButton}
        type="button"
        onClick={handleGoogleSignIn}
      >
        <GoogleMark />
        <span>Continue with Google</span>
      </button>

      {status && (
        <p
          className={styles.demoMessage}
          role={statusType === "error" ? "alert" : "status"}
        >
          {status}
        </p>
      )}

      <div className={styles.divider} aria-hidden="true">
        <span />
        <span className={styles.dividerLabel}>or</span>
        <span />
      </div>

      <form
        className={styles.form}
        method="post"
        noValidate
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
      >
        <div className={styles.field}>
          <label className={styles.label} htmlFor="signin-email">
            Email address
          </label>
          <input
            aria-describedby={emailError ? "signin-email-error" : undefined}
            aria-invalid={Boolean(emailError)}
            autoComplete="email"
            className={
              emailError
                ? `${styles.input} ${styles.inputInvalid}`
                : styles.input
            }
            id="signin-email"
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
            <p className={styles.fieldError} id="signin-email-error" role="alert">
              {emailError}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <div className={styles.passwordLabelRow}>
            <label className={styles.label} htmlFor="signin-password">
              Password
            </label>
            <Link className={styles.forgotLink} href={forgotPasswordHref}>
              Forgot password?
            </Link>
          </div>
          <div className={styles.passwordWrap}>
            <input
              aria-describedby={
                passwordError ? "signin-password-error" : undefined
              }
              aria-invalid={Boolean(passwordError)}
              autoComplete="current-password"
              className={
                passwordError
                  ? `${styles.input} ${styles.passwordInput} ${styles.inputInvalid}`
                  : `${styles.input} ${styles.passwordInput}`
              }
              id="signin-password"
              name="password"
              onChange={handlePasswordChange}
              placeholder="Enter your password"
              ref={passwordInputRef}
              required
              type={showPassword ? "text" : "password"}
              value={password}
            />
            <button
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className={styles.visibilityToggle}
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {passwordError && (
            <p
              className={styles.fieldError}
              id="signin-password-error"
              role="alert"
            >
              {passwordError}
            </p>
          )}
        </div>

        <button
          className={styles.submitButton}
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className={styles.signinPrompt}>
        Don’t have an account? <Link href="/signup">Sign up</Link>
      </p>
    </div>
  );
}
