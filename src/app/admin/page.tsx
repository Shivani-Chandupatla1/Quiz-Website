// =============================================================================
// /admin — Admin overview (admins only).
// Totals at the top, then one row per course with enrollment and score stats.
// =============================================================================
import Link from "next/link";
import { readDb } from "@/lib/db";
import { requireRole } from "@/lib/dal";

export default async function AdminOverview() {
  const admin = await requireRole("admin");
  const db = await readDb();

  const students = db.users.filter((u) => u.role === "student");
  const totalQuestions = db.courses.reduce((sum, c) => sum + c.questions.length, 0);

  // Small stat tiles at the top of the page.
  const stats = [
    { label: "Students", value: students.length },
    { label: "Courses", value: db.courses.length },
    { label: "Questions", value: totalQuestions },
    { label: "Quiz attempts", value: db.results.length },
  ];

  return (
    <main className="mt-6">
      <h1 className="text-3xl font-bold">Welcome, {admin.name}</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className="mt-1 text-3xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-semibold">Courses</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Questions</th>
              <th>Enrolled</th>
              <th>Attempts</th>
              <th>Average score</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {db.courses.map((c) => {
              const enrolled = db.enrollments.filter((e) => e.courseSlug === c.slug).length;
              const results = db.results.filter((r) => r.courseSlug === c.slug);
              // Average percentage across all attempts for this course.
              const avg = results.length
                ? Math.round(results.reduce((sum, r) => sum + (r.score / r.total) * 100, 0) / results.length)
                : null;
              return (
                <tr key={c.slug}>
                  <td className="font-medium">
                    {c.emoji} {c.title}
                  </td>
                  <td>{c.questions.length}</td>
                  <td>{enrolled}</td>
                  <td>{results.length}</td>
                  <td>{avg === null ? "—" : `${avg}%`}</td>
                  <td className="space-x-3 whitespace-nowrap text-right">
                    <Link href={`/admin/results?course=${c.slug}`} className="text-indigo-600 hover:underline">
                      Results
                    </Link>
                    <Link href={`/admin/questions?course=${c.slug}`} className="text-indigo-600 hover:underline">
                      Questions
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
