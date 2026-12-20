// Goals API calls.
// Same-origin requests: the browser sends the login cookies by itself,
// so there is no Authorization header.

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(json.error || "Something went wrong");
    error.status = res.status;
    throw error;
  }

  return json.data;
}

// All my goals, newest first. Optional status: "Active" or "Done"
export function listGoals(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request(`/api/goals${query}`);
}

// target and end_date are optional (end_date is YYYY-MM-DD)
export function createGoal({ title, target, end_date }) {
  const body = { title };
  if (target) body.target = target;
  if (end_date) body.end_date = end_date;

  return request("/api/goals", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// changes can hold title, target, end_date or status
export function updateGoal(id, changes) {
  return request(`/api/goals/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteGoal(id) {
  return request(`/api/goals/${id}`, { method: "DELETE" });
}