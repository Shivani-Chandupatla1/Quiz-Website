// =============================================================================
// Login form (client component).
// `useActionState` wires the form to the `login` Server Action and gives us
// back whatever the action returned (e.g. { error: "Invalid email..." }).
// On success the action redirects, so we never see a success state here.
// =============================================================================
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/app/actions/auth";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

export default function LoginForm({ from }: { from?: string }) {
  const [state, formAction] = useActionState(login, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {/* Remember which page the user tried to open before being sent to login. */}
      <input type="hidden" name="from" value={from ?? ""} />

      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>

      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>

      <FormMessage state={state} />

      <SubmitButton pendingText="Logging in…" className="btn-primary w-full">
        Log in
      </SubmitButton>

      <p className="text-center text-sm text-gray-600 dark:text-gray-400">
        New here?{" "}
        <Link href="/signup" className="font-medium text-indigo-600 hover:underline">
          Create a student account
        </Link>
      </p>
    </form>
  );
}
