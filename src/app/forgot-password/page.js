import { Suspense } from "react";
import AuthPageShell from "../../components/auth/AuthPageShell";
import ForgotPasswordForm from "./ForgotPasswordForm";
import styles from "../signup/Signup.module.css";

export const metadata = {
  title: "Reset your password | Daywell",
  description: "Reset your Daywell account password.",
};

function ForgotPasswordFallback() {
  return (
    <>
      <header className={styles.intro}>
        <h1 className={styles.heading} id="forgot-password-heading">
          Reset your password
        </h1>
        <p className={styles.description}>
          Enter the email address associated with your account, and we’ll help
          you reset your password.
        </p>
      </header>
      <p className={styles.demoMessage}>Loading password reset form…</p>
    </>
  );
}

export default function ForgotPasswordPage() {
  return (
    <AuthPageShell headingId="forgot-password-heading">
      <Suspense fallback={<ForgotPasswordFallback />}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthPageShell>
  );
}
