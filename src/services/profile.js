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

function requireProfile(data) {
  if (
    !data ||
    typeof data !== "object" ||
    (typeof data.first_name !== "string" && data.first_name !== null) ||
    (typeof data.last_name !== "string" && data.last_name !== null)
  ) {
    throw new Error("The profile response was invalid.");
  }

   return {
    first_name: data.first_name ?? "",
    last_name: data.last_name ?? "",
    age: data.age ?? null,
    gender: data.gender ?? null,
    theme: data.theme === "dark" ? "dark" : "light",
  };
}

export async function getProfile() {
  return requireProfile(await request("/api/profile"));
}

export async function updateProfile(profile) {
  return requireProfile(
    await request("/api/profile", {
      method: "PATCH",
      body: profile,
    })
  );
}
