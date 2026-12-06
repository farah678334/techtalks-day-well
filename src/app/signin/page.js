import { Suspense } from "react";
import AuthPageShell from "../../components/auth/AuthPageShell";
import SignInForm from "./SignInForm";
import styles from "../signup/Signup.module.css";

export const metadata = {
  title: "Sign in | Daywell",
  description: "Sign in to continue with your daily routine.",
};

function SignInFallback() {
  return (
    <>
      <header className={styles.intro}>
        <h1 className={styles.heading} id="signin-heading">
          Welcome back
        </h1>
        <p className={styles.description}>
          Sign in to continue with your daily routine.
        </p>
      </header>
      <p className={styles.demoMessage}>Loading sign-in form…</p>
    </>
  );
}

export default function SignInPage() {
  return (
    <AuthPageShell headingId="signin-heading">
      <Suspense fallback={<SignInFallback />}>
        <SignInForm />
      </Suspense>
    </AuthPageShell>
  );
}
