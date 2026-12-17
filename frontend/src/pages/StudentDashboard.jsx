// =============================================================================
// /student — Student dashboard.
//   1. Courses the student is enrolled in (best score + "Take quiz")
//   2. Other courses they can enroll in
//   3. Their recent quiz results
// =============================================================================
import { useState } from "react";
import { Link } from "react-router-dom";
import { pct, post, useApi } from "../api";
import useTitle from "../useTitle";

function CourseInfo({ course }) {
  return (
    <>
      <div className="text-3xl">{course.emoji}</div>
      <h3 className="mt-2 text-lg font-semibold">{course.title}</h3>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{course.description}</p>
    </>
  );
}

export default function StudentDashboard() {
  useTitle("Student dashboard");
  const { data, error, loading, reload } = useApi("/student/dashboard");
  const [busy, setBusy] = useState(null); // slug of the course being (un)enrolled

  async function change(action, slug) {
    setBusy(slug);
    try {
      await post(`/student/${action}`, { course: slug });
      await reload();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(null);
    }
  }

  if (loading && !data) return <p className="p-8 text-center text-gray-500">Loading…</p>;
  if (error) return <p className="p-8 text-center text-red-600">{error.message}</p>;

  const { user, enrolled, available, results } = data;

  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-3xl font-bold">Hi, {user.name} 👋</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-400">Enroll in a course, then take its quiz.</p>

      {/* ---------------- 1. My courses ---------------- */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold">My courses</h2>
        {enrolled.length === 0 ? (
          <p className="mt-3 text-gray-600 dark:text-gray-400">You haven&apos;t enrolled in any courses yet — pick one below.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {enrolled.map((c) => (
              <div key={c.slug} className="card">
                <CourseInfo course={c} />
                <p className="mt-3 text-xs text-gray-500">
                  {c.questionCount} questions · {c.attempts} attempt{c.attempts === 1 ? "" : "s"}
                  {c.best !== null && ` · best ${c.best}%`}
                </p>
                <div className="mt-4 flex items-center gap-3">
                  {c.questionCount > 0 ? (
                    <Link to={`/quiz/${c.slug}`} className="btn-primary">
                      Take quiz
                    </Link>
                  ) : (
                    <span className="text-sm text-gray-500">No questions yet</span>
                  )}
                  <button type="button" className="btn-danger" disabled={busy === c.slug} onClick={() => change("unenroll", c.slug)}>
                    {busy === c.slug ? "…" : "Unenroll"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---------------- 2. Available courses ---------------- */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold">Available courses</h2>
        {available.length === 0 ? (
          <p className="mt-3 text-gray-600 dark:text-gray-400">You&apos;re enrolled in every course. 🎉</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {available.map((c) => (
              <div key={c.slug} className="card">
                <CourseInfo course={c} />
                <p className="mt-3 text-xs text-gray-500">{c.questionCount} questions</p>
                <button type="button" className="btn-primary mt-4" disabled={busy === c.slug} onClick={() => change("enroll", c.slug)}>
                  {busy === c.slug ? "Enrolling…" : "Enroll"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ---------------- 3. Recent results ---------------- */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold">My results</h2>
        {results.length === 0 ? (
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
                {results.map((r) => (
                  <tr key={r.id}>
                    <td>{r.courseTitle}</td>
                    <td>
                      {r.score} / {r.total} ({pct(r.score, r.total)}%)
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
