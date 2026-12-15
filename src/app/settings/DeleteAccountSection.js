"use client";


import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import styles from "./DeleteAccountSection.module.css";

async function readErrorMessage(response) {
  try {
    const body = await response.json();
    return typeof body?.error === "string" ? body.error : "";
  } catch {
    return "";
  }
}

export default function DeleteAccountSection() {
  
  const dialogRef = useRef(null);
  const deletingRef = useRef(false);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const canDelete = confirmText === "DELETE" && !isDeleting;

  function openDialog() {
    setConfirmText("");
    setError("");
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (deletingRef.current) return;
    dialogRef.current?.close();
  }

  async function handleDelete(event) {
    event.preventDefault();
    if (confirmText !== "DELETE" || deletingRef.current) return;

    deletingRef.current = true;
    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });

      if (!response.ok) {
        const message = await readErrorMessage(response);
        throw new Error(message || "Please try again.");
      }
    } catch (caught) {
      setError(
        `Your account couldn’t be deleted. ${
          caught instanceof Error ? caught.message : "Please try again."
        }`
      );
      deletingRef.current = false;
      setIsDeleting(false);
      return;
    }

    try {
      await createClient().auth.signOut({ scope: "local" });
    } catch {
      // The account is already deleted, so a local sign-out problem can be ignored.
    }
    window.location.assign("/");
  }

  return (
    <section className={styles.section} aria-labelledby="delete-account-title">
      <div className={styles.row}>
        <div>
          <h2 className={styles.title} id="delete-account-title">
            Delete account
          </h2>
          <p className={styles.text}>Permanently remove your account and data.</p>
        </div>
        <button className={styles.openButton} type="button" onClick={openDialog}>
          Delete account…
        </button>
      </div>

      <dialog
        className={styles.dialog}
        ref={dialogRef}
        aria-labelledby="delete-dialog-title"
        onCancel={(event) => {
          if (deletingRef.current) event.preventDefault();
        }}
      >
        <form className={styles.form} onSubmit={handleDelete}>
          <h2 className={styles.dialogTitle} id="delete-dialog-title">
            Delete your account?
          </h2>
          <p className={styles.text}>
            Deleting your account permanently removes your profile, check-ins,
            goals and health information. We keep your email and sign-up date
            for our records.
          </p>

          <label className={styles.label} htmlFor="delete-confirm">
            Type DELETE to confirm
          </label>
          <input
            autoComplete="off"
            className={styles.input}
            disabled={isDeleting}
            id="delete-confirm"
            name="delete_confirm"
            onChange={(event) => {
              setConfirmText(event.target.value);
              setError("");
            }}
            value={confirmText}
          />

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <div className={styles.actions}>
            <button
              className={styles.cancelButton}
              disabled={isDeleting}
              onClick={closeDialog}
              type="button"
            >
              Cancel
            </button>
            <button
              className={styles.deleteButton}
              disabled={!canDelete}
              type="submit"
            >
              {isDeleting ? "Deleting…" : "Delete my account"}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}