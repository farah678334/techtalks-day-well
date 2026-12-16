async function request(path) {
  const response = await fetch(path, {
    credentials: "same-origin",
    cache: "no-store",
  });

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

// One entry per day of a month. month looks like "2026-12".
export async function getCalendarMonth(month) {
  const data = await request(`/api/calendar?month=${encodeURIComponent(month)}`);

  if (!Array.isArray(data)) {
    throw new Error("The server response was invalid.");
  }

  return data;
}

// One day: check-in summary and the steps planned for it. date looks like "2026-12-16".
export async function getCalendarDay(date) {
  const data = await request(`/api/calendar/day?date=${encodeURIComponent(date)}`);

  if (!data || !Array.isArray(data.steps)) {
    throw new Error("The server response was invalid.");
  }

  return data;
}