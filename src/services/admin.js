const USER_STATUSES = new Set(["active", "deactivated"]);
const DEACTIVATION_ACTORS = new Set(["user", "admin", "system"]);

async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  let result;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    const error = new Error(
      typeof result?.error === "string"
        ? result.error
        : "Something went wrong"
    );
    error.status = response.status;
    throw error;
  }

  if (!result || !Object.prototype.hasOwnProperty.call(result, "data")) {
    throw new Error("The server response did not contain data.");
  }

  return result.data;
}

function requireCount(value, field) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`The admin overview response was invalid (${field}).`);
  }

  return value;
}

function requireAdminOverview(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The admin overview response was invalid.");
  }

  if (!Array.isArray(data.top_conditions)) {
    throw new Error("The admin overview response was invalid (top_conditions).");
  }

  return {
    active_users: requireCount(data.active_users, "active_users"),
    deactivated_users: requireCount(
      data.deactivated_users,
      "deactivated_users"
    ),
    new_this_week: requireCount(data.new_this_week, "new_this_week"),
    checkins_this_week: requireCount(
      data.checkins_this_week,
      "checkins_this_week"
    ),
    top_conditions: data.top_conditions.map((condition) => {
      if (
        !condition ||
        typeof condition.name !== "string" ||
        !condition.name ||
        !Number.isInteger(condition.count) ||
        condition.count < 0
      ) {
        throw new Error("The admin conditions response was invalid.");
      }

      return { name: condition.name, count: condition.count };
    }),
  };
}

function requireAdminUser(user) {
  if (
    !user ||
    typeof user !== "object" ||
    typeof user.id !== "string" ||
    typeof user.email !== "string" ||
    typeof user.created_at !== "string" ||
    !USER_STATUSES.has(user.status) ||
    (user.deactivated_at !== null &&
      typeof user.deactivated_at !== "string") ||
    (user.deactivated_by !== null &&
      (typeof user.deactivated_by !== "string" ||
        !DEACTIVATION_ACTORS.has(user.deactivated_by)))
  ) {
    throw new Error("The admin users response was invalid.");
  }

  return {
    id: user.id,
    email: user.email,
    created_at: user.created_at,
    status: user.status,
    deactivated_at: user.deactivated_at,
    deactivated_by: user.deactivated_by,
  };
}

export async function getAdminMe() {
  const data = await request("/api/admin/me");
  if (!data || typeof data.is_admin !== "boolean") {
    throw new Error("The admin access response was invalid.");
  }

  return { is_admin: data.is_admin };
}

export async function getAdminOverview() {
  return requireAdminOverview(await request("/api/admin/overview"));
}

export async function getAdminUsers() {
  const data = await request("/api/admin/users");
  if (!Array.isArray(data)) {
    throw new Error("The admin users response was invalid.");
  }

  return data.map(requireAdminUser);
}

export async function deleteAdminUser(id) {
  if (typeof id !== "string" || !id) {
    throw new Error("The user id is invalid.");
  }

  const data = await request(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!data || data.id !== id || data.deleted !== true) {
    throw new Error("The deleted account response was invalid.");
  }

  return { id: data.id, deleted: data.deleted };
}
