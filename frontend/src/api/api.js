
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:3001/api";

export async function apiRequest(
  path,
  { method = "GET", userId, body, headers = {} } = {}
) {
  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  if (userId) {
    requestHeaders["X-User-Id"] = userId;
  }

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The backend returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      result?.error?.message ||
      result?.message ||
      `Request failed (${response.status})`
    );
  }

  return result;
}

// Convenient functions for the user-management feature.
export async function getUsers() {
  const result = await apiRequest("/users");
  return result.data;
}

export async function getCurrentUser(userId) {
  const result = await apiRequest("/users/me", { userId });
  return result.data;
}
