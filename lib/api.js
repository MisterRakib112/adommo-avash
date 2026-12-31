// The ONE place that talks to the Django backend.
//
// - Adds the login token (JWT) to every request
// - When the short-lived "access" token expires, gets a new one with the "refresh" token
//   and repeats the request once
// - Turns error responses into an ApiError with a readable message
//
// The backend address comes from NEXT_PUBLIC_API_URL in .env.local
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
const TOKENS_KEY = "avash_tokens";
export const LOGOUT_EVENT = "avash-logout";

export class ApiError extends Error {
  constructor(status, data) {
    super(readableMessage(status, data));
    this.status = status;
    this.fields = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  }
}

// { "phone": ["Already registered."] } -> "Already registered."
function readableMessage(status, data) {
  if (status === 0) return "Cannot reach the server. Is the backend running?";
  if (data?.detail) return data.detail;
  if (data && typeof data === "object") {
    const first = Object.values(data)[0];
    if (Array.isArray(first) && first.length) return String(first[0]);
    if (typeof first === "string") return first;
  }
  return `Something went wrong (error ${status}).`;
}

// Field errors as { field: "first message" }, ready to show under form inputs
export function fieldErrors(err) {
  const out = {};
  for (const [field, value] of Object.entries(err?.fields ?? {})) {
    if (field === "detail") continue;
    out[field] = Array.isArray(value) ? String(value[0]) : String(value);
  }
  return out;
}

// ---- token storage ----
export function getTokens() {
  try {
    return JSON.parse(localStorage.getItem(TOKENS_KEY));
  } catch {
    return null;
  }
}

export function setTokens(tokens) {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  } catch {}
}

export function clearTokens() {
  try {
    localStorage.removeItem(TOKENS_KEY);
  } catch {}
}

// If several requests fail at the same time, refresh only once.
// true = new access token saved, false = the server rejected the refresh token.
// No network or a server error throws an ApiError: that says nothing about the login, so the tokens stay.
let refreshing = null;
function refreshAccessToken() {
  const tokens = getTokens();
  if (!tokens?.refresh) return Promise.resolve(false);
  refreshing ??= fetch(`${API_URL}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: tokens.refresh }),
    signal: AbortSignal.timeout(20_000), // every request waits for this one, so it must not hang
  })
    .then(async (res) => {
      if (res.status === 401 || res.status === 400) return false;
      if (!res.ok) throw new ApiError(res.status, null);
      const data = await res.json();
      setTokens({ ...tokens, access: data.access });
      return true;
    })
    .catch((err) => {
      throw err instanceof ApiError ? err : new ApiError(0, null);
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function request(path, { method = "GET", body, auth = true, retried = false, signal, blob = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  const tokens = auth ? getTokens() : null;
  if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, null);
  }

  // Access token expired: refresh it and try once more. If the refresh token is rejected, or the new access token is
  // (the password was changed), the user must log in again.
  if (res.status === 401 && auth && tokens?.refresh) {
    if (!retried && (await refreshAccessToken())) return request(path, { method, body, auth, signal, blob, retried: true });
    clearTokens();
    window.dispatchEvent(new Event(LOGOUT_EVENT));
  }

  if (res.status === 204) return null;
  if (blob && res.ok) return res.blob();
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export const api = {
  get: (path, opts) => request(path, opts),
  blob: (path) => request(path, { blob: true }), // a file, e.g. a PDF
  post: (path, body, opts) => request(path, { ...opts, method: "POST", body }),
  put: (path, body, opts) => request(path, { ...opts, method: "PUT", body }),
  patch: (path, body, opts) => request(path, { ...opts, method: "PATCH", body }),
  del: (path, opts) => request(path, { ...opts, method: "DELETE" }),
};

// "/questions/" + { level: "ssc", subject: "" } -> "/questions/?level=ssc"  (empty values are skipped)
export function withQuery(path, params) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
