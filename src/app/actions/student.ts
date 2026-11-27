// =============================================================================
// Student Server Actions: enroll, unenroll, submit a quiz.
//
// IMPORTANT: Server Actions are public HTTP endpoints — anyone could call them,
// not just our buttons. That's why EVERY action starts with requireRole(...)
// instead of trusting that only the right page can reach it.
// =============================================================================
"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { updateDb } from "@/lib/db";
import { requireRole } from "@/lib/dal";

/** Enroll the current student in a course. Used as a <form action={enroll}>. */
export async function enroll(formData: FormData): Promise<void> {
  const user = await requireRole("student");
  const courseSlug = String(formData.get("course") ?? "");

  await updateDb((db) => {
    const courseExists = db.courses.some((c) => c.slug === courseSlug);
    const alreadyEnrolled = db.enrollments.some((e) => e.userId === user.id && e.courseSlug === courseSlug);
    if (courseExists && !alreadyEnrolled) {
      db.enrollments.push({ userId: user.id, courseSlug, enrolledAt: new Date().toISOString() });
    }
  });

  // Tell Next.js to re-render the dashboard with fresh data.
  revalidatePath("/student");
}

/** Remove the current student from a course (their past results are kept). */
export async function unenroll(formData: FormData): Promise<void> {
  const user = await requireRole("student");
  const courseSlug = String(formData.get("course") ?? "");

  await updateDb((db) => {
    db.enrollments = db.enrollments.filter((e) => !(e.userId === user.id && e.courseSlug === courseSlug));
  });

  revalidatePath("/student");
}

export type SubmitResult = { ok: true; score: number; total: number } | { ok: false; error: string };

/**
 * Save a finished quiz attempt.
 * The score is calculated HERE on the server from the stored correct answers,
 * so a student can't fake a perfect score by editing the request.
 */
export async function submitQuiz(courseSlug: string, answers: (number | null)[]): Promise<SubmitResult> {
  const user = await requireRole("student");

  return updateDb((db): SubmitResult => {
    const course = db.courses.find((c) => c.slug === courseSlug);
    if (!course) return { ok: false, error: "Course not found." };

    const enrolled = db.enrollments.some((e) => e.userId === user.id && e.courseSlug === courseSlug);
    if (!enrolled) return { ok: false, error: "You are not enrolled in this course." };

    if (!Array.isArray(answers) || answers.length !== course.questions.length) {
      return { ok: false, error: "The quiz changed while you were taking it. Please try again." };
    }

    // Count answers that match the correct option index.
    const score = course.questions.reduce((sum, q, i) => sum + (answers[i] === q.answer ? 1 : 0), 0);

    db.results.push({
      id: randomUUID(),
      userId: user.id,
      courseSlug,
      score,
      total: course.questions.length,
      answers,
      submittedAt: new Date().toISOString(),
    });

    return { ok: true, score, total: course.questions.length };
  }).finally(() => {
    // Refresh pages that show results.
    revalidatePath("/student");
    revalidatePath("/admin", "layout");
  });
}
