"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import GoogleMark from "../../components/auth/GoogleMark";
import { createClient } from "../../lib/supabase/client";
import styles from "./Signup.module.css";

const CODE_LENGTH = 6;
const DEMO_VERIFICATION_CODE = "123456";
const RESEND_DELAY_SECONDS = 30;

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

      <form className={styles.form} noValidate onSubmit={onEmailSubmit}>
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

function VerificationStep({
  email,
  verificationCode,
  codeError,
  codeInputsRef,
  resendCountdown,
  resendMessage,
  onBack,
  onChangeEmail,
  onCodeChange,
  onCodeKeyDown,
  onCodePaste,
  onResend,
  onSubmit,
}) {
  const minutes = String(Math.floor(resendCountdown / 60)).padStart(2, "0");
  const seconds = String(resendCountdown % 60).padStart(2, "0");

  return (
    <>
      <StepHeading
        title="Verify your email"
        description={
          <>
            Enter the temporary verification code for <strong>{email}</strong>{" "}
            below to continue.
          </>
        }
        onBack={onBack}
      />

      <form className={styles.form} noValidate onSubmit={onSubmit}>
        <fieldset
          className={styles.codeFieldset}
          aria-describedby="demo-code-instructions"
        >
          <legend className={styles.codeLegend}>
            6-digit verification code
          </legend>
          <div className={styles.codeInputs}>
            {verificationCode.map((digit, index) => (
              <input
                aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
                aria-describedby={codeError ? "verification-code-error" : undefined}
                aria-invalid={Boolean(codeError)}
                autoComplete={index === 0 ? "one-time-code" : "off"}
                className={
                  codeError
                    ? `${styles.codeInput} ${styles.inputInvalid}`
                    : styles.codeInput
                }
                inputMode="numeric"
                key={index}
                maxLength={CODE_LENGTH}
                onChange={(event) => onCodeChange(index, event.target.value)}
                onKeyDown={(event) => onCodeKeyDown(index, event)}
                onPaste={(event) => onCodePaste(event)}
                pattern="[0-9]*"
                ref={(element) => {
                  codeInputsRef.current[index] = element;
                }}
                type="text"
                value={digit}
              />
            ))}
          </div>
          {codeError && (
            <p
              className={styles.fieldError}
              id="verification-code-error"
              role="alert"
            >
              {codeError}
            </p>
          )}
        </fieldset>

        <p className={styles.demoNotice} id="demo-code-instructions">
          Frontend demo only: no email has been sent. Use code{" "}
          <strong>{DEMO_VERIFICATION_CODE}</strong> to continue.
        </p>

        <button className={styles.submitButton} type="submit">
          Verify email
        </button>
      </form>

      <div className={styles.resendRow}>
        <span className={styles.resendCountdown}>
          {resendCountdown > 0
            ? `Resend available in ${minutes}:${seconds}`
            : "Didn’t get a code?"}
        </span>
        <button
          className={styles.textLink}
          type="button"
          disabled={resendCountdown > 0}
          onClick={onResend}
        >
          Resend code
        </button>
      </div>

      {resendMessage && (
        <p className={styles.demoMessage} role="status">
          {resendMessage}
        </p>
      )}

      <p className={styles.changeEmail}>
        Wrong address?{" "}
        <button className={styles.textLink} type="button" onClick={onChangeEmail}>
          Change email
        </button>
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

      <form className={styles.form} noValidate onSubmit={onSubmit}>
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
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>

        {completionMessage && (
          <div
            className={styles.demoMessage}
            role={completionError ? "alert" : "status"}
          >
            {completionError ? (
              completionMessage
            ) : (
              <>
                <span lang="ar" dir="rtl">
                  {completionMessage}
                </span>
                <br />
                <Link className={styles.textLink} href="/signin">
                  Login
                </Link>
              </>
            )}
          </div>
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
  const [verificationCode, setVerificationCode] = useState(
    () => Array(CODE_LENGTH).fill("")
  );
  const [codeError, setCodeError] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [resendMessage, setResendMessage] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [completionMessage, setCompletionMessage] = useState("");
  const [completionError, setCompletionError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const codeInputsRef = useRef([]);
  const passwordInputRef = useRef(null);
  const confirmPasswordInputRef = useRef(null);

  useEffect(() => {
    if (step === "verify") {
      codeInputsRef.current[0]?.focus();
    } else if (step === "password") {
      passwordInputRef.current?.focus();
    }
  }, [step]);

  useEffect(() => {
    if (step !== "verify" || resendCountdown === 0) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setResendCountdown((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [step, resendCountdown]);

  function handleGoogleSignUp() {
    setFeedback("Google sign-up isn’t connected in this frontend-only demo.");
  }

  function handleEmailChange(event) {
    setEmail(event.target.value);
    setEmailError("");
    setFeedback("");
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
    setCompletionError(false);
    setVerificationCode(Array(CODE_LENGTH).fill(""));
    setCodeError("");
    setResendMessage("");
    setResendCountdown(RESEND_DELAY_SECONDS);
    setStep("verify");
  }

  function handleCodeChange(index, value) {
    const digits = value.replace(/\D/g, "").slice(0, CODE_LENGTH - index);
    const updatedCode = [...verificationCode];

    if (!digits) {
      updatedCode[index] = "";
      setVerificationCode(updatedCode);
      setCodeError("");
      return;
    }

    digits.split("").forEach((digit, offset) => {
      updatedCode[index + offset] = digit;
    });

    setVerificationCode(updatedCode);
    setCodeError("");
    codeInputsRef.current[
      Math.min(index + digits.length, CODE_LENGTH - 1)
    ]?.focus();
  }

  function handleCodeKeyDown(index, event) {
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      codeInputsRef.current[index - 1]?.focus();
      return;
    }

    if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      event.preventDefault();
      codeInputsRef.current[index + 1]?.focus();
      return;
    }

    if (
      event.key === "Backspace" &&
      !verificationCode[index] &&
      index > 0
    ) {
      event.preventDefault();
      const updatedCode = [...verificationCode];
      updatedCode[index - 1] = "";
      setVerificationCode(updatedCode);
      setCodeError("");
      codeInputsRef.current[index - 1]?.focus();
    }
  }

  function handleCodePaste(event) {
    const pastedDigits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "");

    if (pastedDigits.length < CODE_LENGTH) {
      return;
    }

    event.preventDefault();
    setVerificationCode(pastedDigits.slice(0, CODE_LENGTH).split(""));
    setCodeError("");
    codeInputsRef.current[CODE_LENGTH - 1]?.focus();
  }

  function handleVerificationSubmit(event) {
    event.preventDefault();
    const enteredCode = verificationCode.join("");

    if (enteredCode.length !== CODE_LENGTH) {
      setCodeError("Enter all six digits.");
      codeInputsRef.current[verificationCode.findIndex((digit) => !digit)]?.focus();
      return;
    }

    if (enteredCode !== DEMO_VERIFICATION_CODE) {
      setCodeError("That code doesn’t match the demo code. Try 123456.");
      codeInputsRef.current[0]?.focus();
      return;
    }

    setCodeError("");
    setPasswordError("");
    setConfirmError("");
    setCompletionMessage("");
    setCompletionError(false);
    setStep("password");
  }

  function handleChangeEmail() {
    setEmailError("");
    setFeedback("");
    setCodeError("");
    setResendMessage("");
    setStep("email");
  }

  function handleResendCode() {
    if (resendCountdown > 0) {
      return;
    }

    setVerificationCode(Array(CODE_LENGTH).fill(""));
    setCodeError("");
    setResendCountdown(RESEND_DELAY_SECONDS);
    setResendMessage(
      "No email was sent. The frontend demo code is still 123456."
    );
    codeInputsRef.current[0]?.focus();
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
        throw error;
      }

      if (data.user?.identities?.length === 0) {
        throw new Error("An account with this email already exists. Sign in instead.");
      }

      if (!data.user && !data.session) {
        throw new Error("Unable to create your account. Please try again.");
      }

      setPassword("");
      setConfirmPassword("");
      setCompletionMessage("تفقّدي بريدك الإلكتروني");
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

  function handleBackToVerification() {
    setPasswordError("");
    setConfirmError("");
    setCompletionMessage("");
    setStep("verify");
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

        {step === "verify" && (
          <VerificationStep
            email={email}
            verificationCode={verificationCode}
            codeError={codeError}
            codeInputsRef={codeInputsRef}
            resendCountdown={resendCountdown}
            resendMessage={resendMessage}
            onBack={handleChangeEmail}
            onChangeEmail={handleChangeEmail}
            onCodeChange={handleCodeChange}
            onCodeKeyDown={handleCodeKeyDown}
            onCodePaste={handleCodePaste}
            onResend={handleResendCode}
            onSubmit={handleVerificationSubmit}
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
            onBack={handleBackToVerification}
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
