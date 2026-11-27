// =============================================================================
// /admin/questions?course=<slug> — manage courses and questions (admins only).
//
// Left column:  "New course" form
// Right column: pick a course, add a question to it, see/delete its questions
// =============================================================================
import Link from "next/link";
import { readDb } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { deleteQuestion } from "@/app/actions/admin";
import CourseForm from "@/components/forms/CourseForm";
import QuestionForm from "@/components/forms/QuestionForm";
import SubmitButton from "@/components/forms/SubmitButton";

type Props = {
  searchParams: Promise<{ course?: string }>;
};

export default async function AdminQuestionsPage({ searchParams }: Props) {
  await requireRole("admin");
  const db = await readDb();
  const { course: courseParam } = await searchParams;
  const course = db.courses.find((c) => c.slug === courseParam) ?? db.courses[0];

  return (
    <main className="mt-6 grid gap-8 lg:grid-cols-[1fr_2fr]">
      {/* ---------------- New course ---------------- */}
      <section>
        <h2 className="text-xl font-semibold">New course</h2>
        <div className="card mt-4">
          <CourseForm />
        </div>
      </section>

      {/* ---------------- Questions for the selected course ---------------- */}
      <section>
        <h2 className="text-xl font-semibold">Questions</h2>

        {!course ? (
          <p className="mt-4 text-gray-600 dark:text-gray-400">Create a course first.</p>
        ) : (
          <>
            {/* Course picker */}
            <div className="mt-4 flex flex-wrap gap-2">
              {db.courses.map((c) => (
                <Link
                  key={c.slug}
                  href={`/admin/questions?course=${c.slug}`}
                  className={`rounded-full border px-4 py-1 text-sm ${
                    c.slug === course.slug
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-gray-300 hover:border-indigo-500 dark:border-gray-700"
                  }`}
                >
                  {c.emoji} {c.title} ({c.questions.length})
                </Link>
              ))}
            </div>

            {/* Add question. key= resets the form when switching course. */}
            <div className="card mt-6">
              <h3 className="mb-4 font-semibold">Add a question to {course.title}</h3>
              <QuestionForm key={course.slug} courseSlug={course.slug} />
            </div>

            {/* Existing questions */}
            <ol className="mt-6 space-y-4">
              {course.questions.map((q, i) => (
                <li key={q.id} className="card p-4">
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-medium">
                      {i + 1}. {q.question}
                    </p>
                    <form action={deleteQuestion}>
                      <input type="hidden" name="course" value={course.slug} />
                      <input type="hidden" name="questionId" value={q.id} />
                      <SubmitButton className="btn-danger" pendingText="Deleting…">
                        Delete
                      </SubmitButton>
                    </form>
                  </div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {q.options.map((opt, idx) => (
                      <li
                        key={idx}
                        className={idx === q.answer ? "font-semibold text-green-700 dark:text-green-400" : "text-gray-600 dark:text-gray-400"}
                      >
                        {String.fromCharCode(65 + idx)}. {opt} {idx === q.answer && "✓"}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="mt-2 text-xs text-gray-500">💡 {q.explanation}</p>}
                </li>
              ))}
              {course.questions.length === 0 && (
                <p className="text-gray-600 dark:text-gray-400">No questions in this course yet.</p>
              )}
            </ol>
          </>
        )}
      </section>
    </main>
  );
}
