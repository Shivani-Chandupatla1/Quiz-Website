// =============================================================================
// /quiz/[course] — take the quiz for one course (enrolled students only).
// [course] in the folder name makes this a dynamic route: /quiz/react gives
// params.course === "react".
// =============================================================================
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Quiz from "@/components/Quiz";
import { readDb } from "@/lib/db";
import { requireRole } from "@/lib/dal";

type Props = {
  // In Next.js 15+ params is a Promise and must be awaited.
  params: Promise<{ course: string }>;
};

/** Sets the browser tab title, e.g. "React Quiz". */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const db = await readDb();
  const data = db.courses.find((c) => c.slug === course);
  return { title: data ? `${data.title} Quiz` : "Quiz not found" };
}

export default async function CourseQuizPage({ params }: Props) {
  const user = await requireRole("student");
  const { course: slug } = await params;
  const db = await readDb();

  // 1. Does the course exist? If not, show not-found.tsx.
  const course = db.courses.find((c) => c.slug === slug);
  if (!course) notFound();

  // 2. Is the student enrolled? If not, send them to the dashboard to enroll.
  const enrolled = db.enrollments.some((e) => e.userId === user.id && e.courseSlug === slug);
  if (!enrolled) redirect("/student");

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Link href="/student" className="text-sm text-indigo-600 hover:underline">
        ← Back to dashboard
      </Link>
      <h1 className="mt-2 text-3xl font-bold">
        {course.emoji} {course.title} Quiz
      </h1>
      {course.questions.length === 0 ? (
        <p className="mt-6 text-gray-600 dark:text-gray-400">This course has no questions yet. Check back later!</p>
      ) : (
        <Quiz courseSlug={course.slug} questions={course.questions} />
      )}
    </main>
  );
}
