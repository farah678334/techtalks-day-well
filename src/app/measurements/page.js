
"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Activity,
  HeartPulse,
  LoaderCircle,
  Plus,
  Ruler,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import {
  getMeasurements,
  addMeasurement,
  updateMeasurement,
  deleteMeasurement,
} from "@/services/measurements";
import styles from "./page.module.css";

const MEASUREMENT_TYPES = [
  { value: "weight", label: "Weight", unit: "kg", Icon: Scale },
  {
    value: "blood_sugar",
    label: "Blood Sugar",
    unit: "mg/dL",
    Icon: Activity,
  },
  {
    value: "heart_rate",
    label: "Heart Rate",
    unit: "bpm",
    Icon: HeartPulse,
  },
  { value: "height", label: "Height", unit: "cm", Icon: Ruler },
];

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date) {
  const [, month, day] = date.split("-");

  return `${day}/${month}`;
}

function MeasurementsPage() {
  const [selectedType, setSelectedType] = useState("weight");
  const [measurements, setMeasurements] = useState([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const [value, setValue] = useState("");
  const [measuredOn, setMeasuredOn] = useState(getToday);
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState(null);

  const selectedMeasurementType = MEASUREMENT_TYPES.find(
    (item) => item.value === selectedType
  );

  useEffect(() => {
    let cancelled = false;

    async function loadMeasurements() {
      setLoading(true);
      setError("");
      setActionError("");

      try {
        const data = await getMeasurements(selectedType);

        if (!cancelled) {
          setMeasurements(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load measurements.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMeasurements();

    return () => {
      cancelled = true;
    };
  }, [selectedType, reloadKey]);

  function resetForm() {
    setValue("");
    setMeasuredOn(getToday());
    setNote("");
    setEditingId(null);
  }

  function handleTypeChange(type) {
    setSelectedType(type);
    resetForm();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError("");

    const numericValue = Number(value);

    if (!value.trim() || !Number.isFinite(numericValue) || numericValue <= 0) {
      setActionError("Please enter a value greater than zero.");
      return;
    }

    if (!measuredOn) {
      setActionError("Please select a measurement date.");
      return;
    }

    setSaving(true);

    const measurementData = {
      type: selectedType,
      value: numericValue,
      unit: selectedMeasurementType.unit,
      measured_on: measuredOn,
      note: note.trim(),
    };

    try {
      if (editingId) {
        await updateMeasurement(editingId, measurementData);
      } else {
        await addMeasurement(measurementData);
      }

      const updatedMeasurements = await getMeasurements(selectedType);
      setMeasurements(updatedMeasurements);
      resetForm();
    } catch (err) {
      setActionError(err.message || "Could not save the measurement.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(measurement) {
    setEditingId(measurement.id);
    setValue(String(measurement.value));
    setMeasuredOn(measurement.measured_on);
    setNote(measurement.note || "");
    setActionError("");

    document
      .getElementById("measurement-form")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this measurement?")) {
      return;
    }

    setActionError("");

    try {
      await deleteMeasurement(id);
      setMeasurements((current) =>
        current.filter((measurement) => measurement.id !== id)
      );

      if (editingId === id) {
        resetForm();
      }
    } catch (err) {
      setActionError(err.message || "Could not delete the measurement.");
    }
  }

  const chartMeasurements = [...measurements].sort(
    (a, b) => a.measured_on.localeCompare(b.measured_on)
  );

  const chartWidth = 600;
  const chartHeight = 220;
  const chartPadding = { top: 20, right: 25, bottom: 35, left: 40 };

  const values = chartMeasurements.map((item) => item.value);
  const minimum = values.length ? Math.min(...values) : 0;
  const maximum = values.length ? Math.max(...values) : 0;
  const range = maximum - minimum || 1;

  const points = chartMeasurements.map((item, index) => {
    const x =
      chartPadding.left +
      (index / (chartMeasurements.length - 1)) *
      (chartWidth - chartPadding.left - chartPadding.right);

    const y =
      chartHeight -
      chartPadding.bottom -
      ((item.value - minimum) / range) *
      (chartHeight - chartPadding.top - chartPadding.bottom);

    return { x, y, ...item };
  });

  const chartLine = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <main className={styles.measurements}>
      <div className={styles.content}>
        <header className={styles.pageHeader}>
          <div className={styles.headingGroup}>
            <div className={styles.iconBox}>
              <Ruler className={styles.titleIcon} size={26} />
            </div>

            <div className={styles.headingText}>
              <p className={styles.eyebrow}>DAYWELL / MY HEALTH</p>
              <h1>Measurements</h1>
            </div>
          </div>

          <p className={styles.supportingText}>
            Keep track of your health measurements over time.
          </p>

          <div className={styles.disclaimer}>
            <HeartPulse size={16} />
            <span>A personal tracking tool, not medical advice.</span>
          </div>
        </header>

        <nav className={styles.typeTabs} aria-label="Measurement types">
          {MEASUREMENT_TYPES.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              className={`${styles.typeTab} ${selectedType === value ? styles.activeTab : ""
                }`}
              aria-pressed={selectedType === value}
              onClick={() => handleTypeChange(value)}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>



        <section className={styles.chartCard} aria-labelledby="chart-title">
          <div className={styles.cardHeading}>
            <div>
              <p className={styles.eyebrow}>YOUR HISTORY</p>
              <h2 id="chart-title">
                {selectedMeasurementType.label} Over Time ({selectedMeasurementType.unit})
              </h2>
            </div>
            <span className={styles.unitLabel}>
              {selectedMeasurementType.unit}
            </span>
          </div>

          {loading ? (
            <div className={styles.stateMessage} role="status">
              <LoaderCircle className={styles.spinner} size={22} />
              <span>Loading measurements…</span>
            </div>
          ) : error ? (
            <div className={styles.stateMessage} role="alert">
              <AlertCircle size={22} />
              <div>
                <p>{error}</p>
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={() => setReloadKey((current) => current + 1)}
                >
                  Try again
                </button>
              </div>
            </div>
          ) : chartMeasurements.length < 2 ? (
            <p className={styles.chartEmpty}>
              Add at least 2 values to see a chart.
            </p>
          ) : (
            <div className={styles.chartWrapper}>
              <svg
                className={styles.chart}
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                role="img"
                aria-label={`${selectedMeasurementType.label} measurements over time`}
              >
                <line
                  x1={chartPadding.left}
                  y1={chartPadding.top}
                  x2={chartPadding.left}
                  y2={chartHeight - chartPadding.bottom}
                  className={styles.chartAxis}
                />
                <line
                  x1={chartPadding.left}
                  y1={chartHeight - chartPadding.bottom}
                  x2={chartWidth - chartPadding.right}
                  y2={chartHeight - chartPadding.bottom}
                  className={styles.chartAxis}
                />

                <polyline
                  points={chartLine}
                  className={styles.chartLine}
                />

                {points.map((point) => (
                  <g key={point.id}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="5"
                      className={styles.chartPoint}
                    />

                    <text
                      x={point.x}
                      y={point.y - 12}
                      className={styles.chartLabel}
                      textAnchor="middle"
                    >
                      {point.value} {point.unit}
                    </text>

                    <title>
                      {formatDate(point.measured_on)}: {point.value} {point.unit}
                    </title>
                  </g>
                ))}

                {points.map((point) => (
                  <text
                    key={`date-${point.id}`}
                    x={point.x}
                    y={chartHeight - 8}
                    className={styles.chartLabel}
                    textAnchor="middle"
                  >
                    {formatDate(point.measured_on)}
                  </text>
                ))}
              </svg>
            </div>
          )}
        </section>

        <section className={styles.formCard} aria-labelledby="form-title">
          <div className={styles.cardHeading}>
            <div>
              <p className={styles.eyebrow}>
                {editingId ? "UPDATE ENTRY" : "NEW ENTRY"}
              </p>
              <h2 id="form-title">
                {editingId ? "Edit measurement" : "Add a measurement"}
              </h2>
            </div>
          </div>
          {actionError && (
            <div className={styles.actionError} role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <p>{actionError}</p>
              <button
                type="button"
                onClick={() => setActionError("")}
                aria-label="Dismiss message"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          )}
          <form
            id="measurement-form"
            className={styles.measurementForm}
            onSubmit={handleSubmit}
          >
            <label className={styles.field}>
              <span>
                Value ({selectedMeasurementType.unit})
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="Enter value"
                required
              />
            </label>

            <label className={styles.field}>
              <span>Date</span>
              <input
                type="date"
                value={measuredOn}
                max={getToday()}
                onChange={(event) => setMeasuredOn(event.target.value)}
                required
              />
            </label>

            <label className={styles.field}>
              <span>Note (optional)</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add a note..."
                maxLength={300}
                rows={3}
              />
              <small>{note.length}/300 characters</small>
            </label>

            <div className={styles.formActions}>
              <button
                className={styles.primaryButton}
                type="submit"
                disabled={saving}
              >
                {saving ? (
                  <LoaderCircle size={17} className={styles.spinner} />
                ) : (
                  <Plus size={17} />
                )}
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Add measurement"}
              </button>

              {editingId && (
                <button
                  className={styles.cancelButton}
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className={styles.historyCard} aria-labelledby="history-title">
          <div className={styles.cardHeading}>
            <div>
              <p className={styles.eyebrow}>PAST ENTRIES</p>
              <h2 id="history-title">Measurement history</h2>
            </div>
            <span className={styles.countLabel}>
              {measurements.length} entries
            </span>
          </div>

          {loading ? (
            <p className={styles.historyEmpty}>Loading history…</p>
          ) : error ? (
            <p className={styles.historyEmpty}>
              History is unavailable right now.
            </p>
          ) : measurements.length === 0 ? (
            <p className={styles.historyEmpty}>
              No measurements yet. Add your first entry above.
            </p>
          ) : (
            <ul className={styles.historyList}>
              {measurements.map((measurement) => (
                <li className={styles.historyItem} key={measurement.id}>
                  <div className={styles.historyInfo}>
                    <strong>
                      {measurement.value} {measurement.unit}
                    </strong>
                    <span>{formatDate(measurement.measured_on)}</span>
                    {measurement.note && (
                      <p>{measurement.note}</p>
                    )}
                  </div>

                  <div className={styles.historyActions}>
                    <button
                      type="button"
                      className={styles.editButton}
                      onClick={() => handleEdit(measurement)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={styles.deleteButton}
                      onClick={() => void handleDelete(measurement.id)}
                      aria-label={`Delete measurement from ${formatDate(
                        measurement.measured_on
                      )}`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

export default MeasurementsPage;
