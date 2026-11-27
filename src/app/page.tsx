// =============================================================================
// / — Public home page.
// The main button changes depending on who is looking:
//   visitor -> "Get started" (signup), student -> dashboard, admin -> admin panel
// =============================================================================
import Link from "next/link";
import { readDb } from "@/lib/db";
import { getCurrentUser, homeFor } from "@/lib/dal";

export default async function HomePage() {
  const user = await getCurrentUser();
  const db = await readDb();
  const totalQuestions = db.courses.reduce((sum, c) => sum + c.questions.length, 0);

  return (
    <main className="mx-auto max-w-4xl p-8">
      {/* Hero section */}
      <section className="py-12 text-center">
        <h1 className="text-4xl font-bold sm:text-5xl">Welcome to the Quiz App</h1>
        <p className="mx-auto mt-4 max-w-xl text-gray-600 dark:text-gray-400">
          {db.courses.length} courses and {totalQuestions} questions. Enroll in a course, take its quiz, and track
          your scores.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          {user ? (
            <Link href={homeFor(user.role)} className="btn-primary px-6 py-3">
              {user.role === "admin" ? "Go to admin panel →" : "Go to my dashboard →"}
            </Link>
          ) : (
            <>
              <Link href="/signup" className="btn-primary px-6 py-3">
                Get started
              </Link>
              <Link href="/login" className="btn-secondary px-6 py-3">
                Log in
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Feature tiles */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["📚", "Enroll in courses", "Pick the topics you want to learn."],
          ["✅", "Instant feedback", "See whether you were right after each answer."],
          ["📊", "Track progress", "Every attempt is saved; admins see course-wise results."],
        ].map(([icon, title, text]) => (
          <div key={title} className="card p-5">
            <div className="text-2xl">{icon}</div>
            <h2 className="mt-2 font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
