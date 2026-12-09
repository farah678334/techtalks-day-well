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

export async function getConditions() {
  const data = requireArray(await request("/api/conditions"), "conditions");
  return data.map((condition) =>
    requireRecord(condition, "conditions", ["id", "name"])
  );
}

export async function getUserConditions() {
  const data = requireArray(
    await request("/api/user-conditions"),
    "user conditions"
  );
  return data.map((condition) =>
    requireRecord(condition, "user conditions", ["condition_id"])
  );
}

export async function addUserCondition(conditionId) {
  return requireRecord(
    await request("/api/user-conditions", {
      method: "POST",
      body: { condition_id: conditionId },
    }),
    "saved user condition",
    ["condition_id"]
  );
}

export async function removeUserCondition(conditionId) {
  return requireRecord(
    await request(
      `/api/user-conditions/${encodeURIComponent(conditionId)}`,
      { method: "DELETE" }
    ),
    "removed user condition",
    ["condition_id"]
  );
}

export async function getCustomConditions() {
  const data = requireArray(
    await request("/api/custom-conditions"),
    "custom conditions"
  );
  return data.map((condition) =>
    requireRecord(condition, "custom conditions", ["id", "condition_name"])
  );
}

export async function addCustomCondition(conditionName) {
  return requireRecord(
    await request("/api/custom-conditions", {
      method: "POST",
      body: { condition_name: conditionName },
    }),
    "saved custom condition",
    ["id", "condition_name"]
  );
}

export async function removeCustomCondition(id) {
  return requireRecord(
    await request(`/api/custom-conditions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
    "removed custom condition",
    ["id"]
  );
}
