"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  HeartPulse,
  Pill,
  Ruler,
  ShieldAlert,
  Syringe,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import styles from "./Header.module.css";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Who It’s For", href: "/#who-its-for" },
  { label: "Features", href: "/#features" },
  { label: "FAQ", href: "/#faq" },
];

const authenticatedNavigation = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Daily Check-in", href: "/daily-checkin" },
  { label: "Calendar", href: "/calendar" },
];

const healthNavigation = [
  {
    label: "Health Conditions",
    href: "/health-conditions",
    icon: HeartPulse,
  },
  {
    label: "Medications & Supplements",
    href: "/my-health/medications",
    icon: Pill,
  },
  { label: "Allergies", href: "/my-health/allergies", icon: ShieldAlert },
  { label: "Vaccinations", href: "/my-health/vaccinations", icon: Syringe },
  { label: "Measurements", href: "/measurements", icon: Ruler },
];

const profileItems = [
  { label: "Daily Check-in", href: "/daily-checkin", icon: "checkin" },
  { label: "Reminders", href: "/reminders", icon: "reminders" },
  { label: "Add a Goal", href: "/goals/new", icon: "goal" },
  { label: "Community Notes", href: "/community-notes", icon: "community" },
  { label: "FAQs & Tips", href: "/#faq", icon: "faq" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

function getUserName(user) {
  const metadata = user.user_metadata ?? {};
  const metadataName = [metadata.first_name, metadata.last_name]
    .filter((part) => typeof part === "string" && part.trim())
    .join(" ");

  const name = [
    metadataName,
    metadata.full_name,
    metadata.name,
    user.email?.split("@")[0],
  ].find((candidate) => typeof candidate === "string" && candidate.trim());

  return name?.trim() ?? "";
}

function MenuIcon({ name }) {
  const paths = {
    checkin: (
      <>
        <path d="M9 12l2 2 4-4" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [healthMenuOpen, setHealthMenuOpen] = useState(false);
  const [account, setAccount] = useState(null);
  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const profileAreaRef = useRef(null);
  const supabaseRef = useRef(null);
  const pathname = usePathname();
  const router = useRouter();
  const visibleNavigation = account
    ? authenticatedNavigation
    : navigation;
  const healthNavigationActive = healthNavigation.some(
    (item) => pathname === item.href
  );

  useEffect(() => {
    let active = true;
    let requestId = 0;
    const supabase = createClient();
    supabaseRef.current = supabase;

    async function updateAccount(user) {
      if (!active) return;
      const currentRequestId = ++requestId;

      if (!user) {
        setAccount(null);
        setProfileMenuOpen(false);
        return;
      }

      const fallbackName = getUserName(user);
      setAccount({ email: user.email ?? "", name: fallbackName });

      try {
        const response = await fetch("/api/profile");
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

        if (active && currentRequestId === requestId && profileName) {
          setAccount({ email: data.email ?? user.email ?? "", name: profileName });
        }
      } catch (error) {
        console.error("Could not load the signed-in user's profile.", error);
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void updateAccount(session?.user ?? null);
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Could not check the current sign-in state.", error);
          return;
        }
        void updateAccount(data.session?.user ?? null);
      })
      .catch((error) => {
        if (active) {
          console.error("Could not check the current sign-in state.", error);
        }
      });

    async function refreshAccount() {
      const { data } = await supabase.auth.getSession();
      void updateAccount(data.session?.user ?? null);
    }
    window.addEventListener("daywell-profile-updated", refreshAccount);

    return () => {
      active = false;
      supabaseRef.current = null;
      subscription.unsubscribe();
      window.removeEventListener("daywell-profile-updated", refreshAccount);
    };
  }, []);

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
        setHealthMenuOpen(false);
      }
    }

    if (menuOpen || profileMenuOpen || healthMenuOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen, profileMenuOpen, healthMenuOpen]);

  useEffect(() => {
    if (!healthMenuOpen) return undefined;

    function handlePointerDown(event) {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-health-navigation]")
      ) {
        return;
      }

      setHealthMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [healthMenuOpen]);

  function closeMenu() {
    setMenuOpen(false);
    setProfileMenuOpen(false);
    setHealthMenuOpen(false);
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      const supabase = supabaseRef.current;
      if (!supabase) {
        throw new Error("The auth client is unavailable.");
      }

      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setLogoutError("We couldn’t log you out. Please try again.");
      setIsLoggingOut(false);
      console.error("Could not log out the current user.", error);
      return;
    }

    setIsLoggingOut(false);
    closeMenu();
    router.replace("/signin");
    router.refresh();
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
          {visibleNavigation.map((item) => (
            <Link
              className={styles.navLink}
              href={item.href}
              key={item.label}
              onClick={
                item.label === "Who It’s For" ? scrollToWhoItsFor : undefined
              }
            >
              {item.label}
            </Link>
          ))}
          {account && (
            <div className={styles.healthNavigation} data-health-navigation>
              <button
                aria-controls="desktop-health-menu"
                aria-expanded={healthMenuOpen}
                aria-current={healthNavigationActive ? "page" : undefined}
                className={`${styles.navLink} ${styles.healthNavTrigger} ${healthNavigationActive ? styles.activeNavLink : ""
                  }`}
                type="button"
                onClick={() => setHealthMenuOpen((open) => !open)}
              >
                My Health
                <ChevronDown
                  aria-hidden="true"
                  className={
                    healthMenuOpen ? styles.healthChevronOpen : styles.healthChevron
                  }
                  size={16}
                />
              </button>
              {healthMenuOpen && (
                <div
                  className={styles.healthDropdown}
                  id="desktop-health-menu"
                >
                  {healthNavigation.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;

                    return (
                      <Link
                        aria-current={active ? "page" : undefined}
                        className={`${styles.healthDropdownLink} ${active ? styles.healthDropdownLinkActive : ""
                          }`}
                        href={item.href}
                        key={item.href}
                        onClick={closeMenu}
                      >
                        <Icon aria-hidden="true" size={18} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        <div
          className={
            account
              ? `${styles.actions} ${styles.actionsAuthenticated}`
              : styles.actions
          }
        >
          {account ? (
            <div className={styles.profileArea} ref={profileAreaRef}>
              <button
                className={styles.avatarButton}
                type="button"
                aria-label={`Open profile menu for ${account.name || account.email || "your account"
                  }`}
                aria-expanded={profileMenuOpen}
                aria-controls="profile-menu"
                onClick={() => {
                  setLogoutError("");
                  setProfileMenuOpen((open) => !open);
                }}
              >
                {account.name ? account.name.charAt(0).toUpperCase() : "?"}
              </button>
              {profileMenuOpen && (
                <div className={styles.profileDropdown} id="profile-menu">
                  <div className={styles.profileSummary}>
                    <span className={styles.profileName}>
                      {account.name || account.email}
                    </span>
                    {account.email && (
                      <span className={styles.profileEmail}>{account.email}</span>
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
          {visibleNavigation.map((item) => (
            <Link
              className={styles.mobileLink}
              href={item.href}
              key={item.label}
              onClick={
                item.label === "Who It’s For"
                  ? scrollToWhoItsFor
                  : closeMenu
              }
            >
              {item.label}
            </Link>
          ))}
          {account && (
            <div
              className={styles.mobileHealthNavigation}
              data-health-navigation
            >
              <button
                aria-controls="mobile-health-menu"
                aria-expanded={healthMenuOpen}
                aria-current={healthNavigationActive ? "page" : undefined}
                className={`${styles.mobileLink} ${styles.mobileHealthTrigger} ${healthNavigationActive ? styles.mobileHealthActive : ""
                  }`}
                type="button"
                onClick={() => setHealthMenuOpen((open) => !open)}
              >
                <span>My Health</span>
                <ChevronDown
                  aria-hidden="true"
                  className={
                    healthMenuOpen ? styles.healthChevronOpen : styles.healthChevron
                  }
                  size={18}
                />
              </button>
              {healthMenuOpen && (
                <div
                  className={styles.mobileHealthMenu}
                  id="mobile-health-menu"
                >
                  {healthNavigation.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;

                    return (
                      <Link
                        aria-current={active ? "page" : undefined}
                        className={`${styles.mobileHealthLink} ${active ? styles.mobileHealthLinkActive : ""
                          }`}
                        href={item.href}
                        key={item.href}
                        onClick={closeMenu}
                      >
                        <Icon aria-hidden="true" size={18} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {!account && (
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
