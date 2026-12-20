import Link from "next/link";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.number}>404</p>

        <h1 className={styles.title}>
          Oops! Page not found
        </h1>

        <p className={styles.message}>
          Looks like this page took a little detour.
          Don't worry, let's get you back on track.
        </p>

        <Link href="/" className={styles.homeLink}>
          ← Back to Home
        </Link>

        <p className={styles.footerText}>
          DAY WELL · YOUR DAY, YOUR PACE
        </p>
      </div>
    </main>
  );
}