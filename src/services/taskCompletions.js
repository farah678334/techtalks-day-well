async function request(path, { method = "POST", body } = {}) {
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

// Mark a task as Done or Skipped.
export async function saveTaskCompletion(instructionId, taskDate, status) {
  return request("/api/task-completions", {
    method: "POST",
    body: {
      instruction_id: instructionId,
      task_date: taskDate,
      status,
    },
  });
}
// Remove a task's completion (Done or Skipped).
export async function deleteTaskCompletion(instructionId, taskDate) {
  return request(
    `/api/task-completions?instruction_id=${encodeURIComponent(instructionId)}&task_date=${encodeURIComponent(taskDate)}`,
    {
      method: "DELETE",
    }
  );
}

export async function getTaskCompletions(date) {
  const data = await request(
    `/api/task-completions?date=${encodeURIComponent(date)}`,
    { method: "GET" }
  );
  if (!Array.isArray(data)) {
    throw new Error("The task completions response was invalid.");
  }
  return data;
}