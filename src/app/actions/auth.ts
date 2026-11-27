// =============================================================================
// Authentication Server Actions: signup, login, logout.
//
// "use server" means these functions run ONLY on the server, even though the
// login/signup forms (client components) call them directly. Next.js turns
// each call into a POST request behind the scenes.
// =============================================================================
"use server";

import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import type { FormState, User } from "@/types/quiz";
import { readDb, updateDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, deleteSession } from "@/lib/session";
import { homeFor } from "@/lib/dal";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Read a text field from a form, trimmed. */
function field(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

/**
 * Only allow redirecting to paths inside this site ("/student", not
 * "https://evil.com" or "//evil.com") — prevents "open redirect" attacks.
 */
function safeRedirectPath(from: string): string | null {
  return from.startsWith("/") && !from.startsWith("//") ? from : null;
}

/**
 * Create a new STUDENT account and log them in.
 * Signup can never create an admin — admins are seeded in src/lib/db.ts.
 *
 * Signature `(prevState, formData)` is what React's `useActionState` expects.
 */
export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  // --- Validate input ---
  if (name.length < 2) return { error: "Please enter your name." };
  if (!EMAIL_REGEX.test(email)) return { error: "Please enter a valid email address." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  // Hash outside updateDb so the slow hashing doesn't block other writes.
  const passwordHash = await hashPassword(password);

  // --- Save the user (returns null if the email is taken) ---
  const user = await updateDb((db): User | null => {
    if (db.users.some((u) => u.email === email)) return null;
    const newUser: User = {
      id: randomUUID(),
      name,
      email,
      passwordHash,
      role: "student",
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    return newUser;
  });

  if (!user) return { error: "An account with this email already exists." };

  // --- Log in and go to the student dashboard ---
  await createSession(user);
  redirect("/student");
}

/** Check email + password, set the session cookie, and redirect. */
export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const from = safeRedirectPath(field(formData, "from"));

  if (!email || !password) return { error: "Please enter your email and password." };

  const db = await readDb();
  const user = db.users.find((u) => u.email === email);

  // Same message for "no such user" and "wrong password" so attackers can't
  // discover which emails are registered.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: "Invalid email or password." };
  }

  await createSession(user);

  // Go back to the page they originally wanted, if it belongs to their role's
  // area; otherwise to their dashboard.
  const home = homeFor(user.role);
  const allowed = user.role === "admin" ? ["/admin"] : ["/student", "/quiz"];
  const target = from && allowed.some((p) => from === p || from.startsWith(`${p}/`)) ? from : home;
  redirect(target);
}

/** Delete the session cookie and go back to the login page. */
export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
