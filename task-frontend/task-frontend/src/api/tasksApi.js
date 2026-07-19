// Thin fetch wrapper around the Task API (Express + Mongoose + MongoDB).
// Base URL is configurable via .env (VITE_API_BASE_URL) so this app can point
// at localhost during development, or be built with an EMPTY base URL so
// requests go to relative paths like "/api/tasks" -- the setup used behind
// the Docker/Nginx reverse proxy, where frontend and API share one origin.
// Note: this uses `??` (not `||`) so an explicitly empty string is respected
// instead of falling back -- an empty string is a valid, intentional value here.
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";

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
      // Sends the httpOnly auth cookie set by /api/auth/login|signup.
      // Since the cookie is httpOnly, JS never touches the token directly --
      // the browser attaches it automatically as long as this is set.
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

export const tasksApi = {
  /** Fetch a paginated list of tasks. filters: { status, priority, completed, page, limit, sort } */
  list(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, value);
      }
    });
    const query = params.toString();
    return request(`/api/tasks${query ? `?${query}` : ""}`);
  },

  get(id) {
    return request(`/api/tasks/${id}`);
  },

  create(payload) {
    return request(`/api/tasks`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id, payload) {
    return request(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  replace(id, payload) {
    return request(`/api/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  remove(id) {
    return request(`/api/tasks/${id}`, {
      method: "DELETE",
    });
  },

  health() {
    return request(`/health`);
  },
};

export { ApiError, BASE_URL };
