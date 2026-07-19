import { BASE_URL } from "./tasksApi";

class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      // Send/receive the httpOnly auth cookie on cross-origin requests
      // (frontend on :5173, API on :3000 during local development).
      credentials: "include",
      ...options,
    });
  } catch (networkErr) {
    throw new ApiError(
      `Could not reach the API at ${BASE_URL}. Is the server running?`,
      0,
      networkErr.message
    );
  }

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message = body?.error?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, body?.error?.details);
  }

  return body;
}

export const authApi = {
  signup(payload) {
    return request(`/api/auth/signup`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload) {
    return request(`/api/auth/login`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return request(`/api/auth/logout`, { method: "POST" });
  },

  me() {
    return request(`/api/auth/me`);
  },
};

export { ApiError as AuthApiError };
