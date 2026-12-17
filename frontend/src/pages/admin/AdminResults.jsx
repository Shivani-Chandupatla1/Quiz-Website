// =============================================================================
// /admin/results?course=<slug> — course-wise results.
// For the selected course: summary numbers, one row per student, and every attempt.
// =============================================================================
import { useSearchParams } from "react-router-dom";
import { useApi } from "../../api";
import { CourseTabs, StatTile } from "./AdminLayout";

function CourseResults({ slug }) {
  const { data, error, loading } = useApi(`/admin/results/${encodeURIComponent(slug)}`);

  if (loading) return <p className="mt-6 text-gray-500">Loading…</p>;
  if (error) return <p className="mt-6 text-red-600">{error.message}</p>;

  const { summary, students, attempts } = data;

  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-4">
        <StatTile label="Enrolled" value={summary.enrolled} />
        <StatTile label="Attempts" value={summary.attempts} />
        <StatTile label="Average" value={summary.average === null ? "—" : `${summary.average}%`} />
      </div>

      <h2 className="mt-10 text-xl font-semibold">Students</h2>
      {students.length === 0 ? (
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
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium">{s.name}</td>
                  <td>{s.email}</td>
                  <td>{s.enrolled ? "Enrolled" : "Unenrolled"}</td>
                  <td>{s.attempts}</td>
                  <td>{s.best === null ? "—" : `${s.best}%`}</td>
                  <td>{s.latest ? `${s.latest.score}/${s.latest.total}` : "Not attempted"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-10 text-xl font-semibold">All attempts</h2>
      {attempts.length === 0 ? (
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
              {attempts.map((r) => (
                <tr key={r.id}>
                  <td>{r.studentName}</td>
                  <td>
                    {r.score} / {r.total}
                  </td>
                  <td>{r.percent}%</td>
                  <td>{new Date(r.submittedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function AdminResults() {
  const { data, error, loading } = useApi("/admin/courses");
  const [params, setParams] = useSearchParams();

  if (loading) return <p className="mt-6 text-gray-500">Loading…</p>;
  if (error) return <p className="mt-6 text-red-600">{error.message}</p>;

  const courses = data.courses;
  const course = courses.find((c) => c.slug === params.get("course")) ?? courses[0];
  if (!course) return <p className="mt-6">No courses yet.</p>;

  return (
    <main className="mt-6">
      <h1 className="text-3xl font-bold">Results by course</h1>
      <CourseTabs courses={courses} selected={course.slug} onSelect={(slug) => setParams({ course: slug })} />
      <CourseResults key={course.slug} slug={course.slug} />
    </main>
  );
}
