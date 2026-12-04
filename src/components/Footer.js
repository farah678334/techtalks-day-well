import Image from "next/image";
import Link from "next/link";
import styles from "./Footer.module.css";

const socialProfiles = [
  { name: "Instagram", url: "https://www.instagram.com/hanin.maarouf/" },
  { name: "Reddit", url: "https://www.reddit.com/user/HaninMaarouf/" },
  { name: "LinkedIn", url: "https://linkedin.com/in/haninmaarouf" },
];

function SocialIcon({ name }) {
  if (name === "Instagram") {
    return (
      <svg
        className={styles.socialIcon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.8" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.6" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (name === "Reddit") {
    return (
      <svg
        className={styles.socialIcon}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" />
      </svg>
    );
  }

  return (
    <svg
      className={styles.socialIcon}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M4.6 8.9h3.15v10H4.6zM6.18 4.5a1.82 1.82 0 1 0 0 3.64 1.82 1.82 0 0 0 0-3.64ZM10.4 8.9h3.02v1.36c.69-1.03 1.69-1.64 3.1-1.64 2.7 0 3.88 1.76 3.88 4.62v5.66h-3.15v-5.06c0-1.42-.43-2.36-1.72-2.36-1.36 0-1.98.98-1.98 2.36v5.06H10.4z" />
    </svg>
  );
}

export function FinalCTA() {
  return (
    <section
      className={styles.ctaSection}
      aria-labelledby="final-cta-heading"
    >
      <div className={styles.ctaInner}>
        <div className={styles.ctaCopy}>
          <h2 id="final-cta-heading" className={styles.ctaHeading}>
            Become the architect of your health.
          </h2>
        </div>
      </div>
    </section>
  );
}

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerColumns}>
          <section className={styles.footerGroup} aria-labelledby="footer-explore">
            <h2 id="footer-explore" className={styles.groupHeading}>
              Explore
            </h2>
            <ul className={styles.linkList}>
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="#who-its-for">Who It’s For</Link>
              </li>
              <li>
                <Link href="#features">Features</Link>
              </li>
              <li>
                <Link href="#faq">FAQ</Link>
              </li>
            </ul>
          </section>

          <section className={styles.footerGroup} aria-labelledby="footer-contact">
            <h2 id="footer-contact" className={styles.groupHeading}>
              Contact
            </h2>
            <p className={styles.contactLabel}>Email</p>
            <a
              className={styles.contactLink}
              href="mailto:hello@dayweelhealth.com"
            >
              hello@dayweelhealth.com
            </a>
          </section>

          <section
            className={styles.footerGroup}
            aria-labelledby="footer-social"
          >
            <h2 id="footer-social" className={styles.groupHeading}>
              Follow Daywell
            </h2>
            <ul className={styles.socialList}>
              {socialProfiles.map((profile) => (
                <li key={profile.name}>
                  <a
                    className={styles.socialLink}
                    href={profile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${profile.name} profile (opens in a new tab)`}
                  >
                    <SocialIcon name={profile.name} />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className={styles.bottomRow}>
          <div className={styles.brandBlock}>
            <Link className={styles.brand} href="/" aria-label="Daywell home">
              <Image
                className={styles.logo}
                src="/logo.svg"
                alt=""
                width={56}
                height={56}
                unoptimized
              />
              <span>Daywell</span>
            </Link>
          </div>
          <p className={styles.copyright}>
            © 2026 Daywell Ltd
          </p>
        </div>
      </div>
    </footer>
  );
}
