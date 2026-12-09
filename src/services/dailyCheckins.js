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

function requireArray(data, resource) {
  if (!Array.isArray(data)) {
    throw new Error(`The ${resource} response was invalid.`);
  }

  return data;
}

function requireRecord(data, resource, requiredFields) {
  if (
    !data ||
    typeof data !== "object" ||
    requiredFields.some((field) => typeof data[field] !== "string")
  ) {
    throw new Error(`The ${resource} response was invalid.`);
  }

  return data;
}

function requireCheckin(data) {
  const checkin = requireRecord(data, "check-in", ["id", "checkin_date"]);

  if (
    (checkin.energy_level !== null &&
      ![1, 2, 3].includes(checkin.energy_level)) ||
    (checkin.notes !== null && typeof checkin.notes !== "string")
  ) {
    throw new Error("The check-in response was invalid.");
  }

  return checkin;
}

export async function getDailyCheckins(date) {
  const data = requireArray(
    await request(`/api/daily-checkins?date=${encodeURIComponent(date)}`),
    "check-ins"
  );
  return data.map(requireCheckin);
}

export async function getSymptoms() {
  const data = requireArray(await request("/api/symptoms"), "symptoms");
  return data.map((symptom) =>
    requireRecord(symptom, "symptoms", ["id", "name"])
  );
}

export async function getSymptomLogs(checkinId) {
  const data = requireArray(
    await request(
      `/api/symptom-logs?checkin_id=${encodeURIComponent(checkinId)}`
    ),
    "symptom logs"
  );
  return data.map((log) =>
    requireRecord(log, "symptom logs", ["id", "checkin_id", "symptom_id"])
  );
}

export async function saveDailyCheckin(checkin) {
  return requireCheckin(
    await request("/api/daily-checkins", {
      method: "POST",
      body: checkin,
    })
  );
}

export async function addSymptomLog(checkinId, symptomId) {
  return requireRecord(
    await request("/api/symptom-logs", {
      method: "POST",
      body: { checkin_id: checkinId, symptom_id: symptomId },
    }),
    "saved symptom log",
    ["id", "checkin_id", "symptom_id"]
  );
}

export async function removeSymptomLog(logId) {
  const removed = requireRecord(
    await request(`/api/symptom-logs/${encodeURIComponent(logId)}`, {
      method: "DELETE",
    }),
    "removed symptom log",
    ["id"]
  );

  if (removed.id !== logId) {
    throw new Error("The removed symptom did not match your selection.");
  }

  return removed;
}
