// =============================================================================
// Tiny wrapper around fetch() for talking to the Python backend.
// All endpoints live under /api (proxied to Flask by Vite in development).
// =============================================================================
import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Call the API. Throws ApiError with the server's `error` message on failure. */
export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  return data;
}

export const post = (path, body = {}) => api(path, { method: "POST", body });
export const del = (path) => api(path, { method: "DELETE" });

/**
 * Load data from a GET endpoint when the component mounts (or `path` changes).
 * Returns { data, error, loading, reload }.
 */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  const load = useCallback(async () => {
    try {
      const data = await api(path);
      setState({ data, error: null, loading: false });
    } catch (error) {
      setState({ data: null, error, loading: false });
    }
  }, [path]);

  useEffect(() => {
    setState((s) => ({ ...s, loading: true }));
    load();
  }, [load]);

  return { ...state, reload: load };
}

/** score/total -> whole-number percentage */
export const pct = (score, total) => (total ? Math.round((score / total) * 100) : 0);
