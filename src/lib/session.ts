// =============================================================================
// Session cookies (server only).
//
// When a user logs in we put a small "session" cookie in their browser:
//
//     <base64url(JSON payload)>.<HMAC signature>
//
// The payload holds { userId, role, expiresAt }. The signature is created with
// a secret only the server knows (AUTH_SECRET). If anyone edits the cookie —
// e.g. changes role "student" to "admin" — the signature no longer matches and
// we treat them as logged out.
//
// The cookie is httpOnly, so JavaScript running in the browser can't read it.
// =============================================================================
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { Role } from "@/types/quiz";

export const SESSION_COOKIE = "session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type SessionPayload = {
  userId: string;
  role: Role;
  expiresAt: number; // milliseconds since epoch
};

/**
 * The secret used to sign cookies. Set AUTH_SECRET in .env.local to a long
 * random string (see .env.example). The fallback only exists so the project
 * runs out of the box while learning — never rely on it in production.
 */
function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    console.warn("[auth] AUTH_SECRET is not set — using an insecure development secret.");
  }
  return secret ?? "dev-only-insecure-secret-change-me";
}

function sign(data: string): string {
  return createHmac("sha256", getSecret()).update(data).digest("base64url");
}

/** Payload -> signed token string. */
export function encodeSession(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

/** Signed token string -> payload, or null if missing / tampered / expired. */
export function decodeSession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  // 1. Check the signature (constant-time comparison).
  const expected = Buffer.from(sign(body));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  // 2. Parse the payload and check it hasn't expired.
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (typeof payload.expiresAt !== "number" || payload.expiresAt < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Log a user in by setting the session cookie. Call from a Server Action. */
export async function createSession(user: { id: string; role: Role }): Promise<void> {
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const token = encodeSession({ userId: user.id, role: user.role, expiresAt });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true, // not readable from browser JS
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // basic CSRF protection
    path: "/",
    expires: new Date(expiresAt),
  });
}

/** Log out by deleting the cookie. */
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Read and verify the current request's session cookie. */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  return decodeSession(cookieStore.get(SESSION_COOKIE)?.value);
}
