const MEASUREMENT_TYPES = new Set([
  "weight",
  "blood_sugar",
  "heart_rate",
  "height",
]);

const MEASUREMENT_UNITS = {
  weight: "kg",
  blood_sugar: "mg/dL",
  heart_rate: "bpm",
  height: "cm",
};

async function request(path, { method = "GET", body } = {}) {
  const options = {
    method,
    credentials: "same-origin",
    cache: "no-store",
  };

  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(path, options);
  let result;

  try {
    result = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`The request failed (${response.status}).`);
    }
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      typeof result?.error === "string"
        ? result.error
        : `The request failed (${response.status}).`
    );
  }

  if (!result || !Object.prototype.hasOwnProperty.call(result, "data")) {
    throw new Error("The server response did not contain data.");
  }

  return result.data;
}

function requireMeasurement(data, resource) {
  if (
    !data ||
    typeof data !== "object" ||
    typeof data.id !== "string" ||
    !MEASUREMENT_TYPES.has(data.type) ||
    typeof data.value !== "number" ||
    !Number.isFinite(data.value) ||
    data.value <= 0 ||
    data.unit !== MEASUREMENT_UNITS[data.type] ||
    typeof data.measured_on !== "string" ||
    (data.note !== null && typeof data.note !== "string") ||
    typeof data.created_at !== "string"
  ) {
    throw new Error(`The ${resource} response was invalid.`);
  }

  return data;
}

function requireMeasurementInput({ type, value, unit, measured_on, note = "" }) {
  if (!MEASUREMENT_TYPES.has(type)) {
    throw new Error("The measurement type is invalid.");
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    throw new Error("Value must be greater than zero.");
  }

  if (unit !== MEASUREMENT_UNITS[type]) {
    throw new Error("The measurement unit is invalid.");
  }

  if (
    typeof measured_on !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(measured_on)
  ) {
    throw new Error("Please enter a valid measurement date.");
  }

  if (typeof note !== "string" || note.length > 300) {
    throw new Error("Note must be 300 characters or fewer.");
  }

  return {
    type,
    value: numericValue,
    unit,
    measured_on,
    note: note.trim(),
  };
}

export async function getMeasurements(type) {
  if (type !== undefined && !MEASUREMENT_TYPES.has(type)) {
    throw new Error("The measurement type is invalid.");
  }

  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  const data = await request(`/api/measurements${query}`);

  if (!Array.isArray(data)) {
    throw new Error("The measurements response was invalid.");
  }

  return data.map((measurement) =>
    requireMeasurement(measurement, "measurement")
  );
}

export async function addMeasurement(values) {
  const body = requireMeasurementInput(values);

  return requireMeasurement(
    await request("/api/measurements", {
      method: "POST",
      body,
    }),
    "saved measurement"
  );
}

export async function updateMeasurement(id, values) {
  if (typeof id !== "string" || !id) {
    throw new Error("The measurement id is invalid.");
  }

  const body = requireMeasurementInput(values);

  return requireMeasurement(
    await request(`/api/measurements/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body,
    }),
    "updated measurement"
  );
}

export async function deleteMeasurement(id) {
  if (typeof id !== "string" || !id) {
    throw new Error("The measurement id is invalid.");
  }

  const removed = await request(
    `/api/measurements/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );

  if (!removed || removed.id !== id) {
    throw new Error("The removed measurement did not match your selection.");
  }

  return removed;
}