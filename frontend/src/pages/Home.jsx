// / — Public home page. The main button depends on who is looking.
import { Link } from "react-router-dom";
import { useApi } from "../api";
import { homeFor, useAuth } from "../auth";
import useTitle from "../useTitle";

const FEATURES = [
  ["📚", "Enroll in courses", "Pick the topics you want to learn."],
  ["✅", "Instant feedback", "See whether you were right after each answer."],
  ["📊", "Track progress", "Every attempt is saved; admins see course-wise results."],
];

export default function Home() {
  useTitle(null);
  const { user } = useAuth();
  const { data: stats } = useApi("/stats");

  return (
    <main className="mx-auto max-w-4xl p-8">
      <section className="py-12 text-center">
        <h1 className="text-4xl font-bold sm:text-5xl">Welcome to the Quiz App</h1>
        <p className="mx-auto mt-4 max-w-xl text-gray-600 dark:text-gray-400">
          {stats ? `${stats.courses} courses and ${stats.questions} questions. ` : ""}
          Enroll in a course, take its quiz, and track your scores.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          {user ? (
            <Link to={homeFor(user.role)} className="btn-primary px-6 py-3">
              {user.role === "admin" ? "Go to admin panel →" : "Go to my dashboard →"}
            </Link>
          ) : user === null ? (
            <>
              <Link to="/signup" className="btn-primary px-6 py-3">
                Get started
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3">
                Log in
              </Link>
            </>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map(([icon, title, text]) => (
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
