// /about — explains how the project is put together.
import useTitle from "../useTitle";

export default function About() {
  useTitle("About");
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-3xl font-bold">About</h1>
      <p className="mt-3 text-gray-600 dark:text-gray-400">
        A multi-page quiz app with a React frontend and a Python (Flask) backend that stores everything in SQLite.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Roles</h2>
      <ul className="mt-3 list-disc space-y-1 pl-6 text-gray-600 dark:text-gray-400">
        <li><strong>Students</strong> sign up, enroll in courses, take quizzes and see their own results.</li>
        <li><strong>Admins</strong> create courses and questions and see results for each course.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">How it&apos;s built</h2>
      <ul className="mt-3 list-disc space-y-1 pl-6 text-gray-600 dark:text-gray-400">
        <li><code>frontend/</code> — React + React Router + Tailwind CSS, built with Vite.</li>
        <li><code>frontend/src/auth.jsx</code> redirects visitors away from pages they aren&apos;t allowed to see.</li>
        <li><code>backend/app.py</code> — the Flask JSON API; it checks the session and role on every request.</li>
        <li><code>backend/db.py</code> — the SQLite schema and seed data, saved in <code>backend/quizz.db</code>.</li>
      </ul>
    </main>
  );
}
