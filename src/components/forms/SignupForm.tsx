// =============================================================================
// Signup form (client component). Always creates a STUDENT account —
// the `signup` action never assigns the admin role.
// =============================================================================
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup } from "@/app/actions/auth";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

export default function SignupForm() {
  const [state, formAction] = useActionState(signup, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">Full name</label>
        <input id="name" name="name" autoComplete="name" required minLength={2} className="input" />
      </div>

      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>

      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={6} className="input" />
      </div>

      <div>
        <label htmlFor="confirm" className="label">Confirm password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={6} className="input" />
      </div>

      <FormMessage state={state} />

      <SubmitButton pendingText="Creating account…" className="btn-primary w-full">
        Sign up
      </SubmitButton>

      <p className="text-center text-sm text-gray-600 dark:text-gray-400">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
