const HEALTH_RECORD_TYPES = new Set([
  "medication",
  "allergy",
  "vaccination",
]);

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

function requireRecord(data, resource) {
  if (
    !data ||
    typeof data !== "object" ||
    typeof data.id !== "string" ||
    !HEALTH_RECORD_TYPES.has(data.type) ||
    typeof data.name !== "string" ||
    (data.note !== null && typeof data.note !== "string") ||
    typeof data.created_at !== "string"
  ) {
    throw new Error(`The ${resource} response was invalid.`);
  }

  return data;
}

function requireName(name) {
  if (
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 100
  ) {
    throw new Error("Name must contain 1 to 100 characters.");
  }

  return name.trim();
}

function requireNote(note = "") {
  if (typeof note !== "string" || note.length > 300) {
    throw new Error("Note must be 300 characters or fewer.");
  }

  return note.trim();
}

export async function getHealthRecords(type) {
  if (type !== undefined && !HEALTH_RECORD_TYPES.has(type)) {
    throw new Error("The health record type is invalid.");
  }

  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  const data = await request(`/api/health-records${query}`);
  if (!Array.isArray(data)) {
    throw new Error("The health records response was invalid.");
  }

  return data.map((record) => requireRecord(record, "health record"));
}

export async function addHealthRecord({ type, name, note = "" }) {
  if (!HEALTH_RECORD_TYPES.has(type)) {
    throw new Error("The health record type is invalid.");
  }

  return requireRecord(
    await request("/api/health-records", {
      method: "POST",
      body: {
        type,
        name: requireName(name),
        note: requireNote(note),
      },
    }),
    "saved health record"
  );
}

export async function updateHealthRecord(id, { name, note = "" }) {
  if (typeof id !== "string" || !id) {
    throw new Error("The health record id is invalid.");
  }

  return requireRecord(
    await request(`/api/health-records/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: {
        name: requireName(name),
        note: requireNote(note),
      },
    }),
    "updated health record"
  );
}

export async function deleteHealthRecord(id) {
  if (typeof id !== "string" || !id) {
    throw new Error("The health record id is invalid.");
  }

  const removed = await request(
    `/api/health-records/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  if (!removed || typeof removed.id !== "string" || removed.id !== id) {
    throw new Error("The removed health record did not match your selection.");
  }

  return removed;
}
