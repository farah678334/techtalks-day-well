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

function requireArray(data) {
  if (!Array.isArray(data)) {
    throw new Error("The instructions response was invalid.");
  }

  return data;
}

function requireInstruction(data) {
  if (
    !data ||
    typeof data !== "object" ||
    typeof data.id !== "string" ||
    typeof data.title !== "string"
  ) {
    throw new Error("The instruction response was invalid.");
  }

  return data;
}

// Convert a backend instruction into the format used by our pages.
function mapInstructionToTask(instruction) {
  return {
    id: instruction.id,
    title: instruction.title,
    type: instruction.instructions_type,
    category: instruction.category || "Personal",
    time: instruction.scheduled_time || "",
    essential: instruction.is_essential ?? false,
    done: false,
    skipped: false,
    repeatDays: instruction.repeat_days ?? [0, 1, 2, 3, 4, 5, 6],
    scheduledDate: instruction.scheduled_date ?? null,
  };
}

// Get all instructions.
export async function getInstructions() {
  const data = requireArray(await request("/api/instructions"));

  return data.map((instruction) =>
    mapInstructionToTask(requireInstruction(instruction))
  );
}

// Add an instruction.
export async function addInstruction(instruction) {
  return requireInstruction(
    await request("/api/instructions", {
      method: "POST",
      body: instruction,
    })
  );
}

// Update an instruction.
export async function updateInstruction(id, updates) {
  return requireInstruction(
    await request(`/api/instructions/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: updates,
    })
  );
}

// Delete an instruction.
export async function deleteInstruction(id) {
  return request(`/api/instructions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}