// =============================================================================
// /login — public page. (proxy.ts sends already-logged-in users away.)
// `searchParams.from` is set by proxy.ts when a logged-out user tried to open
// a protected page, so we can send them back there after logging in.
// =============================================================================
import type { Metadata } from "next";
import LoginForm from "@/components/forms/LoginForm";

export const metadata: Metadata = { title: "Log in" };

type Props = {
  // In Next.js 15+ searchParams is a Promise and must be awaited.
  searchParams: Promise<{ from?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { from } = await searchParams;

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="text-3xl font-bold">Log in</h1>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">Students and admins both log in here.</p>
      <div className="card">
        <LoginForm from={from} />
      </div>
    </main>
  );
}
