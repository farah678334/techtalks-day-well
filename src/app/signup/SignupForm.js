"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import GoogleMark from "../../components/auth/GoogleMark";
import { createClient } from "../../lib/supabase/client";
import styles from "./Signup.module.css";

function StepHeading({ title, description, onBack }) {
  return (
    <>
      {onBack && (
        <button className={styles.backButton} type="button" onClick={onBack}>
          <span aria-hidden="true">←</span>
          Back
        </button>
      )}
      <header className={styles.intro}>
        <h1 className={styles.heading} id="signup-heading">
          {title}
        </h1>
        <p className={styles.description}>{description}</p>
      </header>
    </>
  );
}

function EmailStep({
  firstName,
  lastName,
  firstNameError,
  lastNameError,
  email,
  emailError,
  feedback,
  onFirstNameChange,
  onLastNameChange,
  onEmailChange,
  onEmailSubmit,
  onGoogleSignUp,
}) {
  return (
    <>
      <StepHeading
        title="Create your account"
        description="Start building a routine that works with your life."
      />

      <button
        className={styles.googleButton}
        type="button"
        onClick={onGoogleSignUp}
      >
        <GoogleMark />
        <span>Continue with Google</span>
      </button>

      {feedback && (
        <p className={styles.demoMessage} role="status">
          {feedback}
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
        onSubmit={onEmailSubmit}
      >
        <div className={styles.field}>
          <label className={styles.label} htmlFor="signup-first-name">
            First name
          </label>
          <input
            aria-describedby={
              firstNameError ? "signup-first-name-error" : undefined
            }
            aria-invalid={Boolean(firstNameError)}
            autoComplete="given-name"
            className={
              firstNameError
                ? `${styles.input} ${styles.inputInvalid}`
                : styles.input
            }
            id="signup-first-name"
            maxLength={50}
            name="first_name"
            onChange={onFirstNameChange}
            required
            value={firstName}
          />
          {firstNameError && (
            <p
              className={styles.fieldError}
              id="signup-first-name-error"
              role="alert"
            >
              {firstNameError}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="signup-last-name">
            Last name
          </label>
          <input
            aria-describedby={
              lastNameError ? "signup-last-name-error" : undefined
            }
            aria-invalid={Boolean(lastNameError)}
            autoComplete="family-name"
            className={
              lastNameError
                ? `${styles.input} ${styles.inputInvalid}`
                : styles.input
            }
            id="signup-last-name"
            maxLength={50}
            name="last_name"
            onChange={onLastNameChange}
            required
            value={lastName}
          />
          {lastNameError && (
            <p
              className={styles.fieldError}
              id="signup-last-name-error"
              role="alert"
            >
              {lastNameError}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="signup-email">
            Email address
          </label>
          <input
            className={
              emailError
                ? `${styles.input} ${styles.inputInvalid}`
                : styles.input
            }
            id="signup-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="Enter your email"
            value={email}
            onChange={onEmailChange}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "signup-email-error" : undefined}
          />
          {emailError && (
            <p className={styles.fieldError} id="signup-email-error" role="alert">
              {emailError}
            </p>
          )}
        </div>

        <button className={styles.submitButton} type="submit">
          Get started
        </button>
      </form>

      <p className={styles.signinPrompt}>
        Have an account? <Link href="/signin">Sign in</Link>
      </p>
    </>
  );
}

function PasswordStep({
  password,
  confirmPassword,
  showPassword,
  showConfirmPassword,
  passwordError,
  confirmError,
  completionMessage,
  completionError,
  isSubmitting,
  passwordInputRef,
  confirmPasswordInputRef,
  onBack,
  onPasswordChange,
  onConfirmPasswordChange,
  onTogglePassword,
  onToggleConfirmPassword,
  onSubmit,
}) {
  const requirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "At least one uppercase letter", met: /[A-Z]/.test(password) },
    { label: "At least one lowercase letter", met: /[a-z]/.test(password) },
    { label: "At least one number", met: /\d/.test(password) },
  ];
  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;
  const visibleConfirmError =
    confirmError || (passwordsMismatch ? "Passwords don’t match." : "");

  return (
    <>
      <StepHeading
        title="Create your password"
        description="Choose a secure password for your Daywell account."
        onBack={onBack}
      />

      <form
        className={styles.form}
        method="post"
        noValidate
        onSubmit={onSubmit}
        aria-busy={isSubmitting}
      >
        <div className={styles.field}>
          <label className={styles.label} htmlFor="signup-password">
            Password
          </label>
          <div className={styles.passwordWrap}>
            <input
              aria-describedby="password-requirements"
              aria-invalid={Boolean(passwordError)}
              autoComplete="new-password"
              className={
                passwordError
                  ? `${styles.input} ${styles.passwordInput} ${styles.inputInvalid}`
                  : `${styles.input} ${styles.passwordInput}`
              }
              id="signup-password"
              onChange={onPasswordChange}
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
              onClick={onTogglePassword}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <ul className={styles.requirements} id="password-requirements">
            {requirements.map(({ label, met }) => (
              <li
                aria-label={`${label}, ${met ? "met" : "not met"}`}
                className={
                  met
                    ? `${styles.requirement} ${styles.requirementMet}`
                    : styles.requirement
                }
                key={label}
              >
                <span className={styles.requirementMark} aria-hidden="true">
                  {met ? "✓" : ""}
                </span>
                <span>{label}</span>
              </li>
            ))}
          </ul>

          {passwordError && (
            <p className={styles.fieldError} role="alert">
              {passwordError}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="confirm-password">
            Confirm password
          </label>
          <div className={styles.passwordWrap}>
            <input
              aria-describedby={
                visibleConfirmError ? "confirm-password-error" : undefined
              }
              aria-invalid={Boolean(visibleConfirmError)}
              autoComplete="new-password"
              className={
                visibleConfirmError
                  ? `${styles.input} ${styles.passwordInput} ${styles.inputInvalid}`
                  : `${styles.input} ${styles.passwordInput}`
              }
              id="confirm-password"
              onChange={onConfirmPasswordChange}
              ref={confirmPasswordInputRef}
              required
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
            />
            <button
              aria-label={
                showConfirmPassword
                  ? "Hide confirmation password"
                  : "Show confirmation password"
              }
              aria-pressed={showConfirmPassword}
              className={styles.visibilityToggle}
              type="button"
              onClick={onToggleConfirmPassword}
            >
              {showConfirmPassword ? "Hide" : "Show"}
            </button>
          </div>
          {visibleConfirmError && (
            <p
              className={styles.fieldError}
              id="confirm-password-error"
              role="alert"
            >
              {visibleConfirmError}
            </p>
          )}
        </div>

        <button
          className={styles.submitButton}
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>

        {completionMessage && (
          <p
            className={styles.demoMessage}
            role={completionError ? "alert" : "status"}
          >
            {completionMessage}
          </p>
        )}
      </form>
    </>
  );
}

export default function SignupForm() {
  const [step, setStep] = useState("email");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [completionMessage, setCompletionMessage] = useState("");
  const [completionError, setCompletionError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const passwordInputRef = useRef(null);
  const confirmPasswordInputRef = useRef(null);

  useEffect(() => {
    if (step === "password") {
      passwordInputRef.current?.focus();
    }
  }, [step]);

  function handleGoogleSignUp() {
    setFeedback("Google sign-up isn’t connected in this frontend-only demo.");
  }

  function handleFirstNameChange(event) {
    setFirstName(event.target.value);
    setFirstNameError("");
    setFeedback("");
  }

  function handleLastNameChange(event) {
    setLastName(event.target.value);
    setLastNameError("");
    setFeedback("");
  }

  function handleEmailChange(event) {
    setEmail(event.target.value);
    setEmailError("");
    setFeedback("");
  }

  function handleEmailSubmit(event) {
    event.preventDefault();
    const emailInput = event.currentTarget.elements.namedItem("email");
    const firstNameInput =
      event.currentTarget.elements.namedItem("first_name");
    const lastNameInput = event.currentTarget.elements.namedItem("last_name");
    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();
    const normalizedEmail = email.trim();

    if (!normalizedFirstName) {
      setFirstNameError("Enter your first name.");
      firstNameInput.focus();
      return;
    }

    if (!normalizedLastName) {
      setLastNameError("Enter your last name.");
      lastNameInput.focus();
      return;
    }

    if (!normalizedEmail) {
      setEmailError("Enter your email address.");
      emailInput.focus();
      return;
    }

    if (emailInput.validity.typeMismatch) {
      setEmailError("Enter a valid email address.");
      emailInput.focus();
      return;
    }

    setFirstName(normalizedFirstName);
    setLastName(normalizedLastName);
    setFirstNameError("");
    setLastNameError("");
    setEmail(normalizedEmail);
    setEmailError("");
    setFeedback("");
    setStep("password");
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    setPasswordError("");
    setConfirmError("");
    setCompletionMessage("");
    setCompletionError(false);
  }

  function handleConfirmPasswordChange(event) {
    setConfirmPassword(event.target.value);
    setConfirmError("");
    setCompletionMessage("");
    setCompletionError(false);
  }

  async function handleCreateAccount(event) {
    event.preventDefault();
    const meetsRequirements =
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /\d/.test(password);

    if (!meetsRequirements) {
      setPasswordError("Meet all four password requirements to continue.");
      passwordInputRef.current?.focus();
      return;
    }

    if (!confirmPassword) {
      setConfirmError("Confirm your password.");
      confirmPasswordInputRef.current?.focus();
      return;
    }

    if (password !== confirmPassword) {
      setConfirmError("Passwords don’t match.");
      confirmPasswordInputRef.current?.focus();
      return;
    }

    setPasswordError("");
    setConfirmError("");
    setCompletionMessage("");
    setCompletionError(false);
    setIsSubmitting(true);

    try {
      const { data, error } = await createClient().auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (error) {
        const alreadyRegistered =
          error.code === "user_already_exists" ||
          /already registered|already exists/i.test(error.message ?? "");
        setCompletionMessage(
          alreadyRegistered
            ? "An account with this email already exists. Sign in instead."
            : error.message || "Unable to create your account. Please try again."
        );
        setCompletionError(true);
        return;
      }

      if (data.user?.identities?.length === 0) {
        setCompletionMessage(
          "An account with this email already exists. Sign in instead."
        );
        setCompletionError(true);
      } else if (data.session) {
        setCompletionMessage("Your account is ready. You’re signed in.");
      } else if (data.user) {
        setCompletionMessage(
          "Check your email to confirm your account before signing in."
        );
      } else {
        setCompletionMessage(
          "Unable to create your account. Please try again."
        );
        setCompletionError(true);
      }
    } catch (error) {
      setCompletionMessage(
        error instanceof Error
          ? error.message || "Unable to create your account. Please try again."
          : "Unable to create your account. Please try again."
      );
      setCompletionError(true);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleBackToEmail() {
    setPasswordError("");
    setConfirmError("");
    setCompletionMessage("");
    setCompletionError(false);
    setStep("email");
  }

  return (
    <div>
      <div className={styles.stepPanel} key={step}>
        {step === "email" && (
          <EmailStep
            firstName={firstName}
            lastName={lastName}
            firstNameError={firstNameError}
            lastNameError={lastNameError}
            email={email}
            emailError={emailError}
            feedback={feedback}
            onFirstNameChange={handleFirstNameChange}
            onLastNameChange={handleLastNameChange}
            onEmailChange={handleEmailChange}
            onEmailSubmit={handleEmailSubmit}
            onGoogleSignUp={handleGoogleSignUp}
          />
        )}

        {step === "password" && (
          <PasswordStep
            password={password}
            confirmPassword={confirmPassword}
            showPassword={showPassword}
            showConfirmPassword={showConfirmPassword}
            passwordError={passwordError}
            confirmError={confirmError}
            completionMessage={completionMessage}
            completionError={completionError}
            isSubmitting={isSubmitting}
            passwordInputRef={passwordInputRef}
            confirmPasswordInputRef={confirmPasswordInputRef}
            onBack={handleBackToEmail}
            onPasswordChange={handlePasswordChange}
            onConfirmPasswordChange={handleConfirmPasswordChange}
            onTogglePassword={() => setShowPassword((show) => !show)}
            onToggleConfirmPassword={() =>
              setShowConfirmPassword((show) => !show)
            }
            onSubmit={handleCreateAccount}
          />
        )}
      </div>
    </div>
  );
}
