// =============================================================================
// Shown when /quiz/[course] calls notFound() (the course slug doesn't exist).
// =============================================================================
import Link from "next/link";

export default function CourseNotFound() {
  return (
    <main className="mx-auto max-w-2xl p-8 text-center">
      <h1 className="text-3xl font-bold">Course not found</h1>
      <p className="mt-3 text-gray-600 dark:text-gray-400">That quiz doesn&apos;t exist.</p>
      <Link href="/student" className="mt-6 inline-block text-indigo-600 hover:underline">
        ← Back to dashboard
      </Link>
    </main>
  );
}
