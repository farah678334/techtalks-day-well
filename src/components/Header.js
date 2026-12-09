"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import styles from "./Header.module.css";

const publicNavigation = [
  { label: "Home", href: "/" },
  { label: "How it works", href: "/#who-its-for" },
  { label: "Features", href: "/#features" },
];

const authenticatedNavigation = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Habits", href: "/habits" },
  { label: "Check-in", href: "/daily-plan" },
];

const profileItems = [
  { label: "Reminders", href: "/reminders", icon: "reminders" },
  { label: "Add a Goal", href: "/goals/new", icon: "goal" },
  { label: "Community Notes", href: "/community-notes", icon: "community" },
  { label: "FAQs & Tips", href: "/#faq", icon: "faq" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

function getUserName(user) {
  const metadata = user.user_metadata ?? {};
  const firstName = [metadata.first_name, metadata.given_name].find(
    (part) => typeof part === "string" && part.trim()
  );
  const lastName = [metadata.last_name, metadata.family_name].find(
    (part) => typeof part === "string" && part.trim()
  );
  const metadataName = [firstName, lastName]
    .filter((part) => typeof part === "string" && part.trim())
    .join(" ");

  const name = [
    metadataName,
    metadata.full_name,
    metadata.name,
    user.email?.split("@")[0],
  ].find((candidate) => typeof candidate === "string" && candidate.trim());

  return {
    firstName: firstName?.trim() ?? "",
    name: name?.trim() ?? "",
  };
}

function MenuIcon({ name }) {
  const paths = {
    reminders: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    goal: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    community: (
      <>
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 2v-5.5A7.5 7.5 0 1 1 20 11.5Z" />
        <path d="M8 11h.01M12 11h.01M16 11h.01" />
      </>
    ),
    faq: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1.1 1.1-2 1.4-2 3" />
        <path d="M12 17h.01" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4L7.5 15a8 8 0 0 1 0-1.9L6.1 12l1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 1.9Z" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5" />
        <path d="M15 12H3" />
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className={styles.profileItemIcon}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
}

export default function Header() {
  const { user, signOut } = useAuth();
  const isAuthenticated = Boolean(user);
  const navigation = isAuthenticated
    ? authenticatedNavigation
    : publicNavigation;
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [account, setAccount] = useState(null);
  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const profileAreaRef = useRef(null);
  const currentAccount = isAuthenticated
    ? account?.userId === user.id
      ? account
      : {
          userId: user.id,
          email: user.email ?? "",
          ...getUserName(user),
        }
    : null;

  useEffect(() => {
    let active = true;

    if (!user) return;

    const fallback = getUserName(user);

    async function loadProfile() {
      try {
        const response = await fetch("/api/profile", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!response.ok) {
          if (response.status !== 404) {
            console.error("Could not load the signed-in user's profile.");
          }
          return;
        }

        const { data } = await response.json();
        const profileName = [data.first_name, data.last_name]
          .filter((part) => typeof part === "string" && part.trim())
          .join(" ");
        const profileFirstName =
          typeof data.first_name === "string" && data.first_name.trim()
            ? data.first_name.trim()
            : fallback.firstName;

        if (active) {
          setAccount({
            userId: user.id,
            email: data.email ?? user.email ?? "",
            firstName: profileFirstName,
            name: profileName || fallback.name,
          });
        }
      } catch (error) {
        console.error("Could not load the signed-in user's profile.", error);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!profileAreaRef.current?.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }

    if (profileMenuOpen) {
      document.addEventListener("pointerdown", handlePointerDown);
    }

    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [profileMenuOpen]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setProfileMenuOpen(false);
      }
    }

    if (menuOpen || profileMenuOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen, profileMenuOpen]);

  function closeMenu() {
    setMenuOpen(false);
    setProfileMenuOpen(false);
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await signOut();
    } catch (error) {
      setLogoutError("We couldn’t log you out. Please try again.");
      setIsLoggingOut(false);
      console.error("Could not log out the current user.", error);
      return;
    }

    closeMenu();
    setIsLoggingOut(false);
  }

  function scrollToWhoItsFor(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      closeMenu();
      return;
    }

    if (window.location.pathname !== "/") {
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
          href={isAuthenticated ? "/dashboard" : "/"}
          aria-label={isAuthenticated ? "Daywell dashboard" : "Daywell home"}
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
                item.label === "How it works" ? scrollToWhoItsFor : undefined
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div
          className={
            isAuthenticated
              ? `${styles.actions} ${styles.actionsAuthenticated}`
              : styles.actions
          }
        >
          {isAuthenticated ? (
            <div className={styles.profileArea} ref={profileAreaRef}>
              <button
                className={styles.avatarButton}
                type="button"
                aria-label={`Open profile menu for ${
                  currentAccount.name || currentAccount.email || "your account"
                }`}
                aria-expanded={profileMenuOpen}
                aria-controls="profile-menu"
                onClick={() => {
                  setLogoutError("");
                  setProfileMenuOpen((open) => !open);
                }}
              >
                {currentAccount.firstName
                  ? currentAccount.firstName.charAt(0).toUpperCase()
                  : "?"}
              </button>
              {profileMenuOpen && (
                <div className={styles.profileDropdown} id="profile-menu">
                  <div className={styles.profileSummary}>
                    <span className={styles.profileName}>
                      {currentAccount.name || currentAccount.email}
                    </span>
                    {currentAccount.email && (
                      <span className={styles.profileEmail}>
                        {currentAccount.email}
                      </span>
                    )}
                    <Link
                      className={styles.profileConditionsLink}
                      href="/health-conditions"
                      onClick={closeMenu}
                    >
                      Manage health conditions
                    </Link>
                  </div>
                  <nav aria-label="Account navigation">
                    <ul className={styles.profileMenuList}>
                      {profileItems.map((item) => (
                        <li key={item.label}>
                          <Link
                            className={styles.profileMenuItem}
                            href={item.href}
                            onClick={closeMenu}
                          >
                            <MenuIcon name={item.icon} />
                            <span>{item.label}</span>
                          </Link>
                        </li>
                      ))}
                      <li
                        aria-hidden="true"
                        className={styles.profileMenuDivider}
                      />
                      <li>
                        <button
                          className={`${styles.profileMenuItem} ${styles.logoutItem}`}
                          type="button"
                          disabled={isLoggingOut}
                          onClick={handleLogout}
                        >
                          <MenuIcon name="logout" />
                          <span>{isLoggingOut ? "Logging out…" : "Logout"}</span>
                        </button>
                      </li>
                    </ul>
                  </nav>
                  {logoutError && (
                    <p className={styles.logoutError} role="alert">
                      {logoutError}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <Link className={styles.loginLink} href="/signin">
                Login
              </Link>
              <Link className={styles.signupLink} href="/signup">
                Sign Up
              </Link>
            </>
          )}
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
                item.label === "How it works"
                  ? scrollToWhoItsFor
                  : closeMenu
              }
            >
              {item.label}
            </Link>
          ))}
          {!isAuthenticated && (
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
          )}
        </div>
      </nav>
    </header>
  );
}
