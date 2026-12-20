"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  CalendarCheck,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import {
  deleteAdminUser,
  getAdminMe,
  getAdminOverview,
  getAdminUsers,
} from "@/services/admin";
import styles from "./page.module.css";

const STAT_CARDS = [
  { key: "active_users", label: "Active users", Icon: Users },
  { key: "deactivated_users", label: "Deactivated", Icon: UserX },
  { key: "new_this_week", label: "New this week", Icon: UserPlus },
  {
    key: "checkins_this_week",
    label: "Check-ins this week",
    Icon: CalendarCheck,
  },
];

const DATE_FORMAT = new Intl.DateTimeFormat("en", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : DATE_FORMAT.format(date);
}

function formatCount(value) {
  return new Intl.NumberFormat().format(value);
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Please try again.";
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");
  const [overviewAttempt, setOverviewAttempt] = useState(0);
  const [users, setUsers] = useState([]);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [usersAttempt, setUsersAttempt] = useState(0);
  const [userFilter, setUserFilter] = useState("all");
  const [accessDenied, setAccessDenied] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const accessDeniedRef = useRef(false);
  const deletingRef = useRef(false);
  const emailInputRef = useRef(null);
  const dialogRef = useRef(null);
  const dialogOpenerRef = useRef(null);

  const denyAccess = useCallback(() => {
    if (accessDeniedRef.current) return;
    accessDeniedRef.current = true;
    setAccessDenied(true);
    setOverview(null);
    setUsers([]);
    setUsersLoaded(false);
    setOverviewError("");
    setUsersError("");
    setDeleteError("");
    setSelectedUser(null);
    setConfirmationEmail("");
  }, []);

  useEffect(() => {
    let active = true;

    async function loadOverview() {
      setOverviewLoading(true);
      setOverviewError("");

      try {
        const admin = await getAdminMe();
        if (!active || accessDeniedRef.current) return;
        if (!admin.is_admin) {
          denyAccess();
          return;
        }

        const result = await getAdminOverview();
        if (active && !accessDeniedRef.current) setOverview(result);
      } catch (error) {
        if (error?.status === 403) {
          denyAccess();
          return;
        }
        if (!active) return;
        setOverviewError(
          `The admin overview couldn’t be loaded. ${getErrorMessage(error)}`
        );
      } finally {
        if (active) setOverviewLoading(false);
      }
    }

    void loadOverview();

    return () => {
      active = false;
    };
  }, [denyAccess, overviewAttempt]);

  useEffect(() => {
    if (
      activeTab !== "users" ||
      usersLoaded ||
      accessDeniedRef.current
    ) {
      return undefined;
    }

    let active = true;

    async function loadUsers() {
      setUsersLoading(true);
      setUsersError("");

      try {
        const result = await getAdminUsers();
        if (active && !accessDeniedRef.current) {
          setUsers(result);
          setUsersLoaded(true);
        }
      } catch (error) {
        if (error?.status === 403) {
          denyAccess();
          return;
        }
        if (!active) return;
        setUsersError(
          `The user list couldn’t be loaded. ${getErrorMessage(error)}`
        );
      } finally {
        if (active) setUsersLoading(false);
      }
    }

    void loadUsers();

    return () => {
      active = false;
    };
  }, [
    activeTab,
    denyAccess,
    usersAttempt,
    usersLoaded,
  ]);

  useEffect(() => {
    if (!selectedUser) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    emailInputRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      dialogOpenerRef.current?.focus();
    };
  }, [selectedUser]);

  function retryOverview() {
    setOverviewError("");
    setOverviewLoading(true);
    setOverviewAttempt((attempt) => attempt + 1);
  }

  function retryUsers() {
    setUsersError("");
    setUsersLoaded(false);
    setUsersAttempt((attempt) => attempt + 1);
  }

  function openDeleteDialog(user, button) {
    dialogOpenerRef.current = button;
    setSelectedUser(user);
    setConfirmationEmail("");
    setDeleteError("");
  }

  function closeDeleteDialog() {
    if (deletingRef.current) return;
    setSelectedUser(null);
    setConfirmationEmail("");
    setDeleteError("");
  }

  function handleDialogKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeDeleteDialog();
      return;
    }

    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = dialogRef.current.querySelectorAll(
      "button:not(:disabled), input:not(:disabled)"
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function refreshAfterDelete() {
    try {
      const [latestOverview, latestUsers] = await Promise.all([
        getAdminOverview(),
        getAdminUsers(),
      ]);
      if (accessDeniedRef.current) return;

      setOverview(latestOverview);
      setOverviewError("");
      setUsers((current) =>
        current.map(
          (user) =>
            latestUsers.find((latestUser) => latestUser.id === user.id) ??
            user
        )
      );
      setUsersError("");
    } catch (error) {
      if (error?.status === 403) {
        denyAccess();
        return;
      }

      setOverviewError(
        `The overview couldn’t be refreshed. ${getErrorMessage(error)}`
      );
      setUsersError(
        "The account was deactivated, but the latest user details couldn’t be loaded."
      );
    }
  }

  async function handleDelete(event) {
    event.preventDefault();
    if (!selectedUser || deletingRef.current) return;

    if (confirmationEmail !== selectedUser.email) {
      setDeleteError("The email does not match");
      return;
    }

    deletingRef.current = true;
    setIsDeleting(true);
    setDeleteError("");

    try {
      await deleteAdminUser(selectedUser.id);
      const deletedUserId = selectedUser.id;
      setUsers((current) =>
        current.map((user) =>
          user.id === deletedUserId
            ? {
                ...user,
                status: "deactivated",
                deactivated_by: "admin",
              }
            : user
        )
      );
      setSelectedUser(null);
      setConfirmationEmail("");
      void refreshAfterDelete();
    } catch (error) {
      if (error?.status === 403) {
        denyAccess();
      } else {
        setDeleteError(
          `The account couldn’t be deleted. ${getErrorMessage(error)}`
        );
      }
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  }

  if (accessDenied) {
    return (
      <main className={styles.main} id="main-content">
        <p className={styles.accessDenied} role="alert">
          You do not have access to this page.
        </p>
      </main>
    );
  }

  const maxConditionCount = overview
    ? Math.max(0, ...overview.top_conditions.map((item) => item.count))
    : 0;
  const filteredUsers = users.filter((user) => {
    if (userFilter === "active") return user.status === "active";
    if (userFilter === "deactivated") return user.status === "deactivated";
    return true;
  });

  return (
    <main className={styles.main} id="main-content">
      <div className={styles.content}>
        <header className={styles.pageHeader}>
          <div className={styles.titleGroup}>
            <p className={styles.eyebrow}>Daywell administration</p>
            <h1 className={styles.heading}>Admin Dashboard</h1>
            <p className={styles.introText}>
              Review account activity and manage registered users.
            </p>
          </div>
          <span className={styles.adminBadge}>
            <ShieldCheck aria-hidden="true" size={17} />
            Admin access
          </span>
        </header>

        <aside className={styles.privacyNote}>
          <ShieldCheck aria-hidden="true" size={19} />
          <p>
            <strong>Privacy first.</strong> Admins never see check-ins, notes,
            or who has which condition.
          </p>
        </aside>

        <div
          aria-label="Admin dashboard sections"
          className={styles.tabs}
          role="tablist"
        >
          <button
            aria-controls="overview-panel"
            aria-selected={activeTab === "overview"}
            className={
              activeTab === "overview"
                ? `${styles.tab} ${styles.activeTab}`
                : styles.tab
            }
            id="overview-tab"
            onClick={() => setActiveTab("overview")}
            role="tab"
            type="button"
          >
            Overview
          </button>
          <button
            aria-controls="users-panel"
            aria-selected={activeTab === "users"}
            className={
              activeTab === "users"
                ? `${styles.tab} ${styles.activeTab}`
                : styles.tab
            }
            id="users-tab"
            onClick={() => setActiveTab("users")}
            role="tab"
            type="button"
          >
            Users
          </button>
        </div>

        {activeTab === "overview" ? (
          <section
            aria-labelledby="overview-tab"
            className={styles.tabPanel}
            id="overview-panel"
            role="tabpanel"
            tabIndex={0}
          >
            {overviewError && (
              <div className={styles.errorNotice} role="alert">
                <p>{overviewError}</p>
                <button
                  className={styles.retryButton}
                  disabled={overviewLoading}
                  onClick={retryOverview}
                  type="button"
                >
                  Try again
                </button>
              </div>
            )}

            {overviewLoading ? (
              <div className={styles.loadingState} role="status">
                <span className={styles.spinner} aria-hidden="true" />
                Loading admin overview…
              </div>
            ) : overview ? (
              <>
                <div className={styles.statsGrid}>
                  {STAT_CARDS.map(({ key, label, Icon }) => (
                    <article className={styles.statCard} key={key}>
                      <span className={styles.statIcon}>
                        <Icon aria-hidden="true" size={20} strokeWidth={1.8} />
                      </span>
                      <p className={styles.statLabel}>{label}</p>
                      <p className={styles.statValue}>
                        {formatCount(overview[key])}
                      </p>
                    </article>
                  ))}
                </div>

                <section
                  aria-labelledby="conditions-title"
                  className={styles.conditionsCard}
                >
                  <div className={styles.sectionHeading}>
                    <span className={styles.chartIcon}>
                      <Activity aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <h2 id="conditions-title">
                        Most common health conditions
                      </h2>
                      <p>Aggregated counts only</p>
                    </div>
                  </div>

                  {overview.top_conditions.length > 0 ? (
                    <ul className={styles.conditionList}>
                      {overview.top_conditions.map((condition) => {
                        const barWidth =
                          maxConditionCount > 0
                            ? (condition.count / maxConditionCount) * 100
                            : 0;
                        const countTransform =
                          barWidth > 85
                            ? "translate(-100%, -50%)"
                            : "translate(8px, -50%)";

                        return (
                          <li
                            aria-label={`${condition.name}: ${formatCount(
                              condition.count
                            )}`}
                            className={styles.conditionRow}
                            key={condition.name}
                            role="img"
                          >
                            <span className={styles.conditionName}>
                              {condition.name}
                            </span>
                            <div className={styles.conditionTrack}>
                              <span
                                className={styles.conditionBar}
                                style={{ width: `${barWidth}%` }}
                              />
                              <span
                                className={styles.conditionCount}
                                style={{
                                  left: `${barWidth}%`,
                                  transform: countTransform,
                                }}
                              >
                                {formatCount(condition.count)}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className={styles.emptyConditions}>
                      <Activity aria-hidden="true" size={22} />
                      <p>No condition totals are available yet.</p>
                    </div>
                  )}
                </section>
              </>
            ) : null}
          </section>
        ) : (
          <section
            aria-labelledby="users-tab"
            className={styles.tabPanel}
            id="users-panel"
            role="tabpanel"
            tabIndex={0}
          >
            <div className={styles.usersHeading}>
              <div>
                <h2>Users</h2>
                {usersLoaded && !usersLoading && !usersError && (
                  <p>
                    {formatCount(filteredUsers.length)}{" "}
                    {filteredUsers.length === 1 ? "account" : "accounts"}
                  </p>
                )}
              </div>
              <div
                aria-label="Filter users"
                className={styles.filters}
                role="group"
              >
                {[
                  ["all", "All"],
                  ["active", "Active"],
                  ["deactivated", "Deactivated"],
                ].map(([filter, label]) => (
                  <button
                    aria-pressed={userFilter === filter}
                    className={
                      userFilter === filter
                        ? `${styles.filterButton} ${styles.activeFilter}`
                        : styles.filterButton
                    }
                    key={filter}
                    onClick={() => setUserFilter(filter)}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {usersError && (
              <div className={styles.errorNotice} role="alert">
                <p>{usersError}</p>
                <button
                  className={styles.retryButton}
                  disabled={usersLoading}
                  onClick={retryUsers}
                  type="button"
                >
                  Try again
                </button>
              </div>
            )}

            {usersLoading || (!usersLoaded && !usersError) ? (
              <div className={styles.loadingState} role="status">
                <span className={styles.spinner} aria-hidden="true" />
                Loading users…
              </div>
            ) : !usersError && filteredUsers.length > 0 ? (
              <ul className={styles.userList}>
                {filteredUsers.map((user) => {
                  const createdDate = formatDate(user.created_at);
                  const deactivatedDate = formatDate(user.deactivated_at);
                  const actor =
                    user.deactivated_by === "user"
                      ? "the user"
                      : user.deactivated_by;

                  return (
                    <li className={styles.userRow} key={user.id}>
                      <div className={styles.userIdentity}>
                        <span className={styles.userEmail}>{user.email}</span>
                        <span className={styles.userDetails}>
                          Created {createdDate ?? "date unavailable"}
                          {user.status === "deactivated" && (
                            <span className={styles.deactivationDetails}>
                              Deactivated{" "}
                              {deactivatedDate ?? "date unavailable"}
                              {actor ? ` by ${actor}` : ""}
                            </span>
                          )}
                        </span>
                      </div>
                      <span
                        className={
                          user.status === "active"
                            ? `${styles.statusPill} ${styles.activeStatus}`
                            : `${styles.statusPill} ${styles.deactivatedStatus}`
                        }
                      >
                        {user.status === "active" ? "Active" : "Deactivated"}
                      </span>
                      {user.status === "active" && (
                        <button
                          aria-label={`Delete account ${user.email}`}
                          className={styles.deleteButton}
                          onClick={(event) =>
                            openDeleteDialog(user, event.currentTarget)
                          }
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={16} />
                          Delete
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : !usersError ? (
              <div className={styles.emptyUsers}>
                <Users aria-hidden="true" size={26} />
                <h3>
                  {users.length === 0
                    ? "No users yet"
                    : userFilter === "active"
                      ? "No active users"
                      : userFilter === "deactivated"
                        ? "No deactivated users"
                        : "No users found"}
                </h3>
                <p>
                  {users.length === 0
                    ? "User accounts will appear here when they are created."
                    : "Try another filter to see more accounts."}
                </p>
              </div>
            ) : null}
          </section>
        )}
      </div>

      {selectedUser && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDeleteDialog();
          }}
        >
          <section
            aria-labelledby="delete-dialog-title"
            aria-modal="true"
            className={styles.dialog}
            onKeyDown={handleDialogKeyDown}
            ref={dialogRef}
            role="dialog"
          >
            <div className={styles.dialogHeader}>
              <div>
                <p className={styles.dialogEyebrow}>Account management</p>
                <h2 className={styles.dialogTitle} id="delete-dialog-title">
                  Delete this account?
                </h2>
              </div>
              <button
                aria-label="Close"
                className={styles.closeButton}
                disabled={isDeleting}
                onClick={closeDeleteDialog}
                type="button"
              >
                <X aria-hidden="true" size={19} />
              </button>
            </div>

            <p className={styles.dialogDescription}>
              The user&apos;s data will be removed and this action cannot be
              undone.
            </p>

            <form className={styles.deleteForm} onSubmit={handleDelete}>
              <label className={styles.emailLabel} htmlFor="delete-user-email">
                Type this email address exactly to confirm:
              </label>
              <p className={styles.confirmEmail}>{selectedUser.email}</p>
              <input
                autoComplete="off"
                className={styles.emailInput}
                id="delete-user-email"
                ref={emailInputRef}
                value={confirmationEmail}
                onChange={(event) => {
                  setConfirmationEmail(event.target.value);
                  setDeleteError("");
                }}
              />

              {deleteError && (
                <p className={styles.deleteError} role="alert">
                  {deleteError}
                </p>
              )}

              <div className={styles.dialogActions}>
                <button
                  className={styles.cancelButton}
                  disabled={isDeleting}
                  onClick={closeDeleteDialog}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className={styles.confirmDeleteButton}
                  disabled={isDeleting}
                  type="submit"
                >
                  {isDeleting ? "Deleting…" : "Delete account"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
