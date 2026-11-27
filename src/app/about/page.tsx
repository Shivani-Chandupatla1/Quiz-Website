// =============================================================================
// /about — Public page explaining how the project is put together.
// =============================================================================
export default function AboutPage() {
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="text-3xl font-bold">About</h1>
      <p className="mt-3 text-gray-600 dark:text-gray-400">
        A multi-page quiz app built with Next.js (App Router), React, TypeScript and Tailwind CSS.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Roles</h2>
      <ul className="mt-3 list-disc space-y-1 pl-6 text-gray-600 dark:text-gray-400">
        <li><strong>Students</strong> sign up, enroll in courses, take quizzes and see their own results.</li>
        <li><strong>Admins</strong> create courses and questions and see results for each course.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">How it&apos;s built</h2>
      <ul className="mt-3 list-disc space-y-1 pl-6 text-gray-600 dark:text-gray-400">
        <li><code>src/proxy.ts</code> redirects visitors away from pages they aren&apos;t allowed to see.</li>
        <li><code>src/lib/session.ts</code> stores a signed, httpOnly session cookie.</li>
        <li><code>src/lib/dal.ts</code> checks the user and role on every protected page and action.</li>
        <li><code>src/app/actions/</code> holds the Server Actions (login, enroll, submit quiz, add question…).</li>
        <li><code>src/lib/db.ts</code> saves everything to <code>data/db.json</code>.</li>
      </ul>
    </main>
  );
}
