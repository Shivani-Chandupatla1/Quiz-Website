// =============================================================================
// /admin/results?course=<slug> — course-wise results (admins only).
//
// Pick a course from the tabs at the top. For that course we show:
//   - summary numbers (enrolled, attempts, average)
//   - one row per enrolled student (attempts, best, latest)
//   - every individual attempt, newest first
// =============================================================================
import Link from "next/link";
import { readDb } from "@/lib/db";
import { requireRole } from "@/lib/dal";

type Props = {
  searchParams: Promise<{ course?: string }>;
};

/** score/total -> whole-number percentage */
const pct = (score: number, total: number) => Math.round((score / total) * 100);

export default async function AdminResultsPage({ searchParams }: Props) {
  await requireRole("admin");
  const db = await readDb();
  const { course: courseParam } = await searchParams;

  // Default to the first course if none (or an unknown one) is selected.
  const course = db.courses.find((c) => c.slug === courseParam) ?? db.courses[0];
  if (!course) return <p className="mt-6">No courses yet.</p>;

  // Look up users quickly by id.
  const userById = new Map(db.users.map((u) => [u.id, u]));

  const results = db.results
    .filter((r) => r.courseSlug === course.slug)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)); // newest first

  // Students to list = everyone enrolled + anyone who has results (even if they later unenrolled).
  const enrolledIds = db.enrollments.filter((e) => e.courseSlug === course.slug).map((e) => e.userId);
  const studentIds = [...new Set([...enrolledIds, ...results.map((r) => r.userId)])];

  const average = results.length
    ? Math.round(results.reduce((sum, r) => sum + pct(r.score, r.total), 0) / results.length)
    : null;

  return (
    <main className="mt-6">
      <h1 className="text-3xl font-bold">Results by course</h1>

      {/* Course tabs — each is a link that changes ?course= in the URL. */}
      <div className="mt-4 flex flex-wrap gap-2">
        {db.courses.map((c) => (
          <Link
            key={c.slug}
            href={`/admin/results?course=${c.slug}`}
            className={`rounded-full border px-4 py-1 text-sm ${
              c.slug === course.slug
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-gray-300 hover:border-indigo-500 dark:border-gray-700"
            }`}
          >
            {c.emoji} {c.title}
          </Link>
        ))}
      </div>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-sm text-gray-500">Enrolled</p>
          <p className="mt-1 text-2xl font-bold">{enrolledIds.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Attempts</p>
          <p className="mt-1 text-2xl font-bold">{results.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Average</p>
          <p className="mt-1 text-2xl font-bold">{average === null ? "—" : `${average}%`}</p>
        </div>
      </div>

      {/* Per-student summary */}
      <h2 className="mt-10 text-xl font-semibold">Students</h2>
      {studentIds.length === 0 ? (
        <p className="mt-3 text-gray-600 dark:text-gray-400">No students enrolled yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Best</th>
                <th>Latest</th>
              </tr>
            </thead>
            <tbody>
              {studentIds.map((id) => {
                const student = userById.get(id);
                const mine = results.filter((r) => r.userId === id); // already newest first
                const best = mine.length ? Math.max(...mine.map((r) => pct(r.score, r.total))) : null;
                const latest = mine[0];
                return (
                  <tr key={id}>
                    <td className="font-medium">{student?.name ?? "Deleted user"}</td>
                    <td>{student?.email ?? "—"}</td>
                    <td>{enrolledIds.includes(id) ? "Enrolled" : "Unenrolled"}</td>
                    <td>{mine.length}</td>
                    <td>{best === null ? "—" : `${best}%`}</td>
                    <td>{latest ? `${latest.score}/${latest.total}` : "Not attempted"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Every attempt */}
      <h2 className="mt-10 text-xl font-semibold">All attempts</h2>
      {results.length === 0 ? (
        <p className="mt-3 text-gray-600 dark:text-gray-400">No attempts yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Score</th>
                <th>Percent</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id}>
                  <td>{userById.get(r.userId)?.name ?? "Deleted user"}</td>
                  <td>
                    {r.score} / {r.total}
                  </td>
                  <td>{pct(r.score, r.total)}%</td>
                  <td>{new Date(r.submittedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
