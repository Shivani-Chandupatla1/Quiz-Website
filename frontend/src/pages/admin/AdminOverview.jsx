// /admin — totals at the top, then one row per course with enrollment and score stats.
import { Link } from "react-router-dom";
import { useApi } from "../../api";
import { StatTile } from "./AdminLayout";

export default function AdminOverview() {
  const { data, error, loading } = useApi("/admin/overview");

  if (loading) return <p className="mt-6 text-gray-500">Loading…</p>;
  if (error) return <p className="mt-6 text-red-600">{error.message}</p>;

  const { user, stats, courses } = data;

  return (
    <main className="mt-6">
      <h1 className="text-3xl font-bold">Welcome, {user.name}</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile big label="Students" value={stats.students} />
        <StatTile big label="Courses" value={stats.courses} />
        <StatTile big label="Questions" value={stats.questions} />
        <StatTile big label="Quiz attempts" value={stats.attempts} />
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
            {courses.map((c) => (
              <tr key={c.slug}>
                <td className="font-medium">
                  {c.emoji} {c.title}
                </td>
                <td>{c.questionCount}</td>
                <td>{c.enrolled}</td>
                <td>{c.attempts}</td>
                <td>{c.average === null ? "—" : `${c.average}%`}</td>
                <td className="space-x-3 whitespace-nowrap text-right">
                  <Link to={`/admin/results?course=${c.slug}`} className="text-indigo-600 hover:underline">
                    Results
                  </Link>
                  <Link to={`/admin/questions?course=${c.slug}`} className="text-indigo-600 hover:underline">
                    Questions
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
