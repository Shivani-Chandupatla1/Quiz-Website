// =============================================================================
// Data Access Layer (DAL) — the single place that answers "who is the user?"
//
// proxy.ts does a quick, optimistic check using only the cookie. These helpers
// do the *real* check: verify the cookie AND confirm the user still exists in
// the database. Every protected page and every Server Action calls one of them.
// =============================================================================
import { cache } from "react";
import { redirect } from "next/navigation";
import type { PublicUser, Role } from "@/types/quiz";
import { readDb } from "./db";
import { getSession } from "./session";

/** Where each role lands after logging in. */
export function homeFor(role: Role): string {
  return role === "admin" ? "/admin" : "/student";
}

/**
 * Returns the logged-in user (without the password hash) or null.
 * Wrapped in React `cache` so calling it several times while rendering one
 * request (navbar + page + ...) only reads the database once.
 */
export const getCurrentUser = cache(async (): Promise<PublicUser | null> => {
  const session = await getSession();
  if (!session) return null;

  const db = await readDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) return null;

  // Copy only the safe fields — the password hash never leaves this function.
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
});

/** Use in pages/actions that need ANY logged-in user. Redirects to /login otherwise. */
export async function requireUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Use in pages/actions that need a specific role.
 * Logged-out users go to /login; users with the wrong role go to their own home.
 */
export async function requireRole(role: Role): Promise<PublicUser> {
  const user = await requireUser();
  if (user.role !== role) redirect(homeFor(user.role));
  return user;
}
