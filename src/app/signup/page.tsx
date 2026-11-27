// =============================================================================
// /signup — public page for creating a student account.
// =============================================================================
import type { Metadata } from "next";
import SignupForm from "@/components/forms/SignupForm";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="text-3xl font-bold">Create an account</h1>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">
        Sign up as a student to enroll in courses and take quizzes.
      </p>
      <div className="card">
        <SignupForm />
      </div>
    </main>
  );
}
