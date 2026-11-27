// =============================================================================
// /student — Student dashboard (students only).
// Shows:
//   1. Courses the student is enrolled in (with best score + "Take quiz")
//   2. Other courses they can enroll in
//   3. Their recent quiz results
// =============================================================================
import type { Metadata } from "next";
import Link from "next/link";
import { readDb } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { enroll, unenroll } from "@/app/actions/student";
import SubmitButton from "@/components/forms/SubmitButton";

export const metadata: Metadata = { title: "Student dashboard" };

export default async function StudentDashboard() {
  // Real auth check (proxy.ts only did a quick cookie check).
  const user = await requireRole("student");
  const db = await readDb();

  // Which course slugs is this student enrolled in?
  const enrolledSlugs = new Set(db.enrollments.filter((e) => e.userId === user.id).map((e) => e.courseSlug));
  const enrolledCourses = db.courses.filter((c) => enrolledSlugs.has(c.slug));
  const availableCourses = db.courses.filter((c) => !enrolledSlugs.has(c.slug));

  // This student's results, newest first.
  const myResults = db.results
    .filter((r) => r.userId === user.id)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const courseTitle = (slug: string) => db.courses.find((c) => c.slug === slug)?.title ?? slug;

  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-3xl font-bold">Hi, {user.name} 👋</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-400">Enroll in a course, then take its quiz.</p>

      {/* ---------------- 1. My courses ---------------- */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold">My courses</h2>
        {enrolledCourses.length === 0 ? (
          <p className="mt-3 text-gray-600 dark:text-gray-400">You haven&apos;t enrolled in any courses yet — pick one below.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {enrolledCourses.map((c) => {
              const attempts = myResults.filter((r) => r.courseSlug === c.slug);
              const best = attempts.reduce<number | null>(
                (max, r) => Math.max(max ?? 0, Math.round((r.score / r.total) * 100)),
                null,
              );
              return (
                <div key={c.slug} className="card">
                  <div className="text-3xl">{c.emoji}</div>
                  <h3 className="mt-2 text-lg font-semibold">{c.title}</h3>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{c.description}</p>
                  <p className="mt-3 text-xs text-gray-500">
                    {c.questions.length} questions · {attempts.length} attempt{attempts.length === 1 ? "" : "s"}
                    {best !== null && ` · best ${best}%`}
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    {c.questions.length > 0 ? (
                      <Link href={`/quiz/${c.slug}`} className="btn-primary">
                        Take quiz
                      </Link>
                    ) : (
                      <span className="text-sm text-gray-500">No questions yet</span>
                    )}
                    {/* A form whose action is a Server Action — works even without JavaScript. */}
                    <form action={unenroll}>
                      <input type="hidden" name="course" value={c.slug} />
                      <SubmitButton className="btn-danger" pendingText="…">
                        Unenroll
                      </SubmitButton>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------------- 2. Available courses ---------------- */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold">Available courses</h2>
        {availableCourses.length === 0 ? (
          <p className="mt-3 text-gray-600 dark:text-gray-400">You&apos;re enrolled in every course. 🎉</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {availableCourses.map((c) => (
              <div key={c.slug} className="card">
                <div className="text-3xl">{c.emoji}</div>
                <h3 className="mt-2 text-lg font-semibold">{c.title}</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{c.description}</p>
                <p className="mt-3 text-xs text-gray-500">{c.questions.length} questions</p>
                <form action={enroll} className="mt-4">
                  <input type="hidden" name="course" value={c.slug} />
                  <SubmitButton pendingText="Enrolling…">Enroll</SubmitButton>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---------------- 3. Recent results ---------------- */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold">My results</h2>
        {myResults.length === 0 ? (
          <p className="mt-3 text-gray-600 dark:text-gray-400">No quiz attempts yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Score</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {myResults.slice(0, 10).map((r) => (
                  <tr key={r.id}>
                    <td>{courseTitle(r.courseSlug)}</td>
                    <td>
                      {r.score} / {r.total} ({Math.round((r.score / r.total) * 100)}%)
                    </td>
                    <td>{new Date(r.submittedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
