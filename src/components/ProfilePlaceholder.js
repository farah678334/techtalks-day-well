import Link from "next/link";
import styles from "./ProfilePlaceholder.module.css";

export default function ProfilePlaceholder({ title, description }) {
  return (
    <>
      <main className={styles.main} id="main-content">
        <section className={styles.card} aria-labelledby="placeholder-title">
          <span className={styles.eyebrow}>Daywell</span>
          <h1 className={styles.title} id="placeholder-title">
            {title}
          </h1>
          <p className={styles.description}>{description}</p>
          <Link className={styles.homeLink} href="/">
            Back to Daywell
          </Link>
        </section>
      </main>
    </>
  );
}
