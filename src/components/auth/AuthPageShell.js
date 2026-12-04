import Image from "next/image";
import Link from "next/link";
import styles from "./AuthPageShell.module.css";

export default function AuthPageShell({ headingId, children }) {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <Link className={styles.brand} href="/" aria-label="Daywell home">
          <Image
            className={styles.logo}
            src="/logo.svg"
            alt=""
            width={48}
            height={48}
            unoptimized
          />
          <span>Daywell</span>
        </Link>

        <section className={styles.card} aria-labelledby={headingId}>
          {children}
        </section>
      </div>
    </main>
  );
}
