// @ts-check
/**
 * Thin fetch wrapper over the Persona Manager API (task8.md 8.1).
 *
 * The embedded App Bridge script (the `<script src=".../app-bridge.js">` tag
 * in index.html) patches `window.fetch` so same-origin `/api/*` requests
 * automatically carry the session-token `Authorization` header — there's no
 * separate "authenticated fetch" hook to write. This module's job is just
 * JSON in/out plus turning the backend's error shapes (lib/errors.js: 422
 * field errors, 502 friendly Shopify-outage message, 500 generic) into one
 * normalized `ApiError` a Banner/Toast can render directly.
 */

export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {{ status: number, fields?: Record<string, string[] | undefined> }} info
   */
  constructor(message, { status, fields } = { status: 0 }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

/**
 * @param {string} path
 * @param {RequestInit} [options]
 */
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    // Network failure / offline — fetch() itself rejected, no response at all.
    throw new ApiError("Couldn't reach the app's server — check your connection and try again.", {
      status: 0,
    });
  }

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message = body?.error || `Something went wrong (${response.status}). Please try again.`;
    throw new ApiError(message, { status: response.status, fields: body?.fields });
  }

  return body;
}

function withJsonBody(method) {
  return (path, body) =>
    request(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

export const api = {
  get: (path) => request(path),
  post: withJsonBody("POST"),
  patch: withJsonBody("PATCH"),
  put: withJsonBody("PUT"),
  delete: (path) => request(path, { method: "DELETE" }),
};
