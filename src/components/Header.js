"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./Header.module.css";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Who It’s For", href: "#who-its-for" },
  { label: "Features", href: "#features" },
  { label: "FAQ", href: "#faq" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  function scrollToWhoItsFor(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      closeMenu();
      return;
    }

    event.preventDefault();
    closeMenu();
    document.getElementById("who-its-for")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    window.history.replaceState(null, "", "#who-its-for");
  }

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link
          className={styles.brand}
          href="/"
          aria-label="Daywell home"
          onClick={closeMenu}
        >
          <Image
            className={styles.logo}
            src="/logo.svg"
            alt=""
            width={52}
            height={52}
            unoptimized
          />
          <span>Daywell</span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Primary navigation">
          {navigation.map((item) => (
            <Link
              className={styles.navLink}
              href={item.href}
              key={item.label}
              onClick={
                item.href === "#who-its-for" ? scrollToWhoItsFor : undefined
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.actions}>
          <Link className={styles.loginLink} href="/signin">
            Login
          </Link>
          <Link className={styles.signupLink} href="/signup">
            Sign Up
          </Link>
        </div>

        <button
          className={styles.menuButton}
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className={menuOpen ? styles.menuIconOpen : styles.menuIcon}>
            <span />
            <span />
          </span>
        </button>
      </div>

      <nav
        id="mobile-navigation"
        className={menuOpen ? styles.mobileNavOpen : styles.mobileNav}
        aria-label="Mobile navigation"
      >
        <div className={styles.mobileLinks}>
          {navigation.map((item) => (
            <Link
              className={styles.mobileLink}
              href={item.href}
              key={item.label}
              onClick={
                item.href === "#who-its-for"
                  ? scrollToWhoItsFor
                  : closeMenu
              }
            >
              {item.label}
            </Link>
          ))}
          <div className={styles.mobileActions}>
            <Link
              className={styles.mobileLogin}
              href="/signin"
              onClick={closeMenu}
            >
              Login
            </Link>
            <Link
              className={styles.mobileSignup}
              href="/signup"
              onClick={closeMenu}
            >
              Sign Up
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
