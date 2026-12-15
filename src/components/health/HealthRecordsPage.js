"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  HeartPulse,
  Pencil,
  Pill,
  Plus,
  ShieldAlert,
  Syringe,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  addHealthRecord,
  deleteHealthRecord,
  getHealthRecords,
  updateHealthRecord,
} from "@/services/healthRecords";
import styles from "./HealthRecordsPage.module.css";

const sectionDetails = {
  medication: {
    title: "Medications & Supplements",
    shortLabel: "medication",
    description:
      "Keep the medications and supplements you take together in one easy-to-find place.",
    emptyTitle: "Your list is clear",
    emptyDescription:
      "Add a medication or supplement to keep your personal health notes organized.",
    Icon: Pill,
  },
  allergy: {
    title: "Allergies",
    shortLabel: "allergy",
    description:
      "Keep a personal record of allergies and the notes you want close at hand.",
    emptyTitle: "No allergies recorded",
    emptyDescription:
      "Add an allergy whenever you’re ready. Your records stay private to your account.",
    Icon: ShieldAlert,
  },
  vaccination: {
    title: "Vaccinations",
    shortLabel: "vaccination",
    description:
      "Organize your vaccination records and keep helpful notes together.",
    emptyTitle: "No vaccinations recorded",
    emptyDescription:
      "Add a vaccination to start building an organized record in one place.",
    Icon: Syringe,
  },
};

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Please try again.";
}

function getCreatedAtLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function HealthRecordsPage({ type }) {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id;
  const section = sectionDetails[type];
  const SectionIcon = section.Icon;
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [modalMode, setModalMode] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [form, setForm] = useState({ name: "", note: "" });
  const [formError, setFormError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const nameInputRef = useRef(null);
  const discardKeepRef = useRef(null);
  const modalRef = useRef(null);
  const openerRef = useRef(null);
  const deletingRef = useRef(false);
  const isModalOpen = modalMode !== null;
  const initialName = editingRecord?.name ?? "";
  const initialNote = editingRecord?.note ?? "";
  const hasUnsavedChanges =
    form.name !== initialName || form.note !== initialNote;

  useEffect(() => {
    if (isAuthLoading) return;
    if (!userId) {
      router.replace("/signin");
      return;
    }

    let active = true;

    async function loadRecords() {
      setIsLoading(true);
      setLoadError("");

      try {
        const result = await getHealthRecords(type);
        if (active) setRecords(result);
      } catch (error) {
        if (active) {
          setLoadError(
            `Your ${section.shortLabel} records couldn’t be loaded. ${getErrorMessage(
              error
            )}`
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadRecords();

    return () => {
      active = false;
    };
  }, [isAuthLoading, loadAttempt, router, section.shortLabel, type, userId]);

  useEffect(() => {
    if (!isModalOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameInputRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      openerRef.current?.focus();
    };
  }, [isModalOpen]);

  useEffect(() => {
    if (confirmDiscard) {
      discardKeepRef.current?.focus();
    } else if (isModalOpen) {
      nameInputRef.current?.focus();
    }
  }, [confirmDiscard, isModalOpen]);

  function openAddModal() {
    openerRef.current = document.activeElement;
    setConfirmDeleteId(null);
    setEditingRecord(null);
    setForm({ name: "", note: "" });
    setFormError("");
    setConfirmDiscard(false);
    setModalMode("add");
    setActionError("");
  }

  function openEditModal(record) {
    openerRef.current = document.activeElement;
    setConfirmDeleteId(null);
    setEditingRecord(record);
    setForm({ name: record.name, note: record.note ?? "" });
    setFormError("");
    setConfirmDiscard(false);
    setModalMode("edit");
    setActionError("");
  }

  function closeModal() {
    setModalMode(null);
    setEditingRecord(null);
    setFormError("");
    setConfirmDiscard(false);
  }

  function requestModalClose() {
    if (isSaving) return;
    if (hasUnsavedChanges) {
      setConfirmDiscard(true);
      return;
    }

    closeModal();
  }

  function handleModalKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (confirmDiscard) {
        setConfirmDiscard(false);
      } else {
        requestModalClose();
      }
      return;
    }

    if (event.key !== "Tab" || !modalRef.current) return;
    const focusable = modalRef.current.querySelectorAll(
      "button:not(:disabled), input:not(:disabled), textarea:not(:disabled)"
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

  async function handleSave(event) {
    event.preventDefault();
    if (isSaving) return;

    const name = form.name.trim();
    const note = form.note.trim();
    if (!name || name.length > 100 || note.length > 300) {
      setFormError(
        !name
          ? "Enter a name to continue."
          : name.length > 100
            ? "Name must be 100 characters or fewer."
            : "Note must be 300 characters or fewer."
      );
      return;
    }

    setIsSaving(true);
    setFormError("");
    setActionError("");

    try {
      if (modalMode === "edit" && editingRecord) {
        await updateHealthRecord(editingRecord.id, { name, note });
        setNotice(
          `${section.shortLabel[0].toUpperCase()}${section.shortLabel.slice(
            1
          )} record updated.`
        );
      } else {
        await addHealthRecord({ type, name, note });
        setNotice(
          `${section.shortLabel[0].toUpperCase()}${section.shortLabel.slice(
            1
          )} record added.`
        );
      }
      closeModal();
      setLoadAttempt((attempt) => attempt + 1);
    } catch (error) {
      setFormError(
        `Your ${section.shortLabel} record couldn’t be saved. ${getErrorMessage(
          error
        )}`
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(record) {
    if (confirmDeleteId !== record.id || deletingRef.current) return;

    deletingRef.current = true;
    setDeletingId(record.id);
    setActionError("");
    setNotice("");

    try {
      await deleteHealthRecord(record.id);
      setConfirmDeleteId(null);
      setLoadAttempt((attempt) => attempt + 1);
    } catch (error) {
      setActionError(
        `“${record.name}” couldn’t be deleted. ${getErrorMessage(error)}`
      );
    } finally {
      deletingRef.current = false;
      setDeletingId(null);
    }
  }

  function retryLoad() {
    setNotice("");
    setIsLoading(true);
    setLoadError("");
    setLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <main className={styles.main} id="main-content">
      <div className={styles.content}>
        <header className={styles.pageIntro}>
          <div className={styles.headingRow}>
            <span className={styles.headingIcon}>
              <SectionIcon aria-hidden="true" size={25} strokeWidth={1.8} />
            </span>
            <div>
              <p className={styles.eyebrow}>My Health</p>
              <h1 className={styles.heading}>{section.title}</h1>
            </div>
          </div>
          <p className={styles.introText}>{section.description}</p>
        </header>

        <div className={styles.medicalNotice}>
          <HeartPulse aria-hidden="true" size={18} />
          <p>
            A personal organization tool, not a substitute for professional
            medical advice.
          </p>
        </div>

        {(loadError || actionError) && (
          <div className={styles.errorNotice} role="alert">
            <p>{loadError || actionError}</p>
            {loadError && (
              <button
                className={styles.retryButton}
                disabled={isLoading}
                type="button"
                onClick={retryLoad}
              >
                Try again
              </button>
            )}
          </div>
        )}

        {notice && (
          <p className={styles.successNotice} role="status">
            {notice}
          </p>
        )}

        <section className={styles.recordsSection} aria-labelledby="records-title">
          <div className={styles.recordsHeading}>
            <div>
              <h2 className={styles.sectionHeading} id="records-title">
                Your records
              </h2>
              {!isLoading && !loadError && (
                <p className={styles.recordCount}>
                  {records.length} {records.length === 1 ? "record" : "records"}
                </p>
              )}
            </div>
            <button
              className={styles.addButton}
              disabled={isLoading}
              type="button"
              onClick={openAddModal}
            >
              <Plus aria-hidden="true" size={18} />
              <span>Add {section.shortLabel}</span>
            </button>
          </div>

          {isLoading ? (
            <div className={styles.loadingState} role="status">
              <span className={styles.spinner} aria-hidden="true" />
              <span>Loading your {section.shortLabel} records…</span>
            </div>
          ) : !loadError && records.length > 0 ? (
            <ul className={styles.recordGrid}>
              {records.map((record) => {
                const createdAt = getCreatedAtLabel(record.created_at);
                const isDeleting = deletingId === record.id;

                return (
                  <li className={styles.recordCard} key={record.id}>
                    <div className={styles.recordCardHeader}>
                      <div className={styles.recordIcon}>
                        <SectionIcon
                          aria-hidden="true"
                          size={20}
                          strokeWidth={1.8}
                        />
                      </div>
                      <div className={styles.recordActions}>
                        <button
                          aria-label={`Edit ${record.name}`}
                          className={styles.iconButton}
                          disabled={isDeleting || confirmDeleteId === record.id}
                          type="button"
                          onClick={() => openEditModal(record)}
                        >
                          <Pencil aria-hidden="true" size={17} />
                        </button>
                        <button
                          aria-label={`Delete ${record.name}`}
                          className={`${styles.iconButton} ${styles.deleteIconButton}`}
                          disabled={isDeleting}
                          type="button"
                          onClick={() => {
                            setActionError("");
                            setNotice("");
                            setConfirmDeleteId(record.id);
                          }}
                        >
                          <Trash2 aria-hidden="true" size={17} />
                        </button>
                      </div>
                    </div>
                    <h3 className={styles.recordName}>{record.name}</h3>
                    {record.note ? (
                      <p className={styles.recordNote}>{record.note}</p>
                    ) : (
                      <p className={styles.noNote}>No note added</p>
                    )}
                    {createdAt && (
                      <p className={styles.recordDate}>
                        <CalendarDays aria-hidden="true" size={15} />
                        <span>Added {createdAt}</span>
                      </p>
                    )}
                    {confirmDeleteId === record.id && (
                      <div
                        className={styles.deleteConfirmation}
                        role="group"
                        aria-label={`Confirm deleting ${record.name}`}
                      >
                        <p>
                          Remove <strong>{record.name}</strong> from your
                          records?
                        </p>
                        <div className={styles.deleteConfirmationActions}>
                          <button
                            className={styles.keepButton}
                            disabled={isDeleting}
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Keep record
                          </button>
                          <button
                            className={styles.confirmDeleteButton}
                            disabled={isDeleting}
                            type="button"
                            onClick={() => void handleDelete(record)}
                          >
                            {isDeleting ? "Deleting…" : "Delete"}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : !loadError ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>
                <SectionIcon aria-hidden="true" size={28} strokeWidth={1.7} />
              </span>
              <h3 className={styles.emptyTitle}>{section.emptyTitle}</h3>
              <p className={styles.emptyDescription}>
                {section.emptyDescription}
              </p>
              <button
                className={styles.emptyAddButton}
                type="button"
                onClick={openAddModal}
              >
                <Plus aria-hidden="true" size={18} />
                Add {section.shortLabel}
              </button>
            </div>
          ) : null}
        </section>
      </div>

      {isModalOpen && (
        <div
          className={styles.overlay}
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) requestModalClose();
          }}
        >
          <section
            aria-labelledby="health-record-modal-title"
            aria-modal="true"
            className={styles.modal}
            ref={modalRef}
            role="dialog"
            onKeyDown={handleModalKeyDown}
          >
            {confirmDiscard ? (
              <div className={styles.discardPrompt}>
                <span className={styles.discardIcon}>
                  <X aria-hidden="true" size={21} />
                </span>
                <h2 className={styles.modalTitle} id="health-record-modal-title">
                  Discard your changes?
                </h2>
                <p className={styles.modalDescription}>
                  Your unsaved changes will be lost if you leave this form.
                </p>
                <div className={styles.modalActions}>
                  <button
                    className={styles.secondaryButton}
                    ref={discardKeepRef}
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                  >
                    Keep editing
                  </button>
                  <button
                    className={styles.discardButton}
                    type="button"
                    onClick={closeModal}
                  >
                    Discard changes
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className={styles.modalHeader}>
                  <div>
                    <p className={styles.modalEyebrow}>{section.title}</p>
                    <h2
                      className={styles.modalTitle}
                      id="health-record-modal-title"
                    >
                      {modalMode === "edit"
                        ? `Edit ${section.shortLabel}`
                        : `Add ${section.shortLabel}`}
                    </h2>
                  </div>
                  <button
                    aria-label="Close form"
                    className={styles.closeButton}
                    disabled={isSaving}
                    type="button"
                    onClick={requestModalClose}
                  >
                    <X aria-hidden="true" size={19} />
                  </button>
                </div>

                <form className={styles.recordForm} onSubmit={handleSave}>
                  <div className={styles.formField}>
                    <label className={styles.fieldLabel} htmlFor="record-name">
                      Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      autoComplete="off"
                      className={styles.textInput}
                      id="record-name"
                      disabled={isSaving}
                      maxLength={100}
                      name="name"
                      placeholder={`Enter ${section.shortLabel} name`}
                      ref={nameInputRef}
                      required
                      value={form.name}
                      onChange={(event) => {
                        setForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }));
                        setFormError("");
                      }}
                    />
                    <span className={styles.characterCount}>
                      {form.name.length}/100
                    </span>
                  </div>

                  <div className={styles.formField}>
                    <label className={styles.fieldLabel} htmlFor="record-note">
                      Note <span className={styles.optionalLabel}>Optional</span>
                    </label>
                    <textarea
                      className={styles.textarea}
                      id="record-note"
                      disabled={isSaving}
                      maxLength={300}
                      name="note"
                      placeholder="Add any details you’d like to remember"
                      rows={4}
                      value={form.note}
                      onChange={(event) => {
                        setForm((current) => ({
                          ...current,
                          note: event.target.value,
                        }));
                        setFormError("");
                      }}
                    />
                    <span className={styles.characterCount}>
                      {form.note.length}/300
                    </span>
                  </div>

                  {formError && (
                    <p className={styles.formError} role="alert">
                      {formError}
                    </p>
                  )}

                  <div className={styles.modalActions}>
                    <button
                      className={styles.secondaryButton}
                      disabled={isSaving}
                      type="button"
                      onClick={requestModalClose}
                    >
                      Cancel
                    </button>
                    <button
                      className={styles.saveButton}
                      disabled={isSaving}
                      type="submit"
                    >
                      {isSaving
                        ? "Saving…"
                        : modalMode === "edit"
                          ? "Save changes"
                          : "Save record"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
