// =============================================================================
// Who is logged in?
//
// <AuthProvider> asks the backend (/api/auth/me) once when the app loads and
// shares the answer through React context. Components call useAuth().
//
// <RequireRole> and <GuestOnly> wrap routes in App.jsx to redirect people away
// from pages they can't use. This is only for a nicer UX: the backend checks
// the session and role on EVERY API request, so it's the real security.
// =============================================================================
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api, post } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // undefined = still loading, null = logged out, object = logged in
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  const login = useCallback(async (email, password) => {
    const { user } = await post("/auth/login", { email, password });
    setUser(user);
    return user;
  }, []);

  const signup = useCallback(async (fields) => {
    const { user } = await post("/auth/signup", fields);
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    await post("/auth/logout");
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, login, signup, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Where each role lands after logging in. */
export function homeFor(role) {
  return role === "admin" ? "/admin" : "/student";
}

/** Path prefixes each role may be sent back to after logging in. */
const ROLE_AREAS = { admin: ["/admin"], student: ["/student", "/quiz"] };

/**
 * After login, go back to the page the user originally wanted if it belongs
 * to their role's area; otherwise to their dashboard.
 */
export function redirectTarget(role, from) {
  const ok = typeof from === "string" && from.startsWith("/") && !from.startsWith("//");
  const allowed = ok && ROLE_AREAS[role].some((p) => from === p || from.startsWith(`${p}/`));
  return allowed ? from : homeFor(role);
}

function Loading() {
  return <p className="p-8 text-center text-gray-500">Loading…</p>;
}

/** Logged-out -> /login?from=..., wrong role -> their own dashboard. */
export function RequireRole({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (user === undefined) return <Loading />;
  if (!user) {
    const from = location.pathname + location.search;
    return <Navigate to={`/login?from=${encodeURIComponent(from)}`} replace />;
  }
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

/** Login/signup pages: already-logged-in users go to their dashboard. */
export function GuestOnly({ children }) {
  const { user } = useAuth();
  if (user === undefined) return <Loading />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}
