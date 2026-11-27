// =============================================================================
// Admin Server Actions: create courses, create and delete questions.
// Each action checks requireRole("admin") first — see the note in student.ts.
// =============================================================================
"use server";

import { revalidatePath } from "next/cache";
import type { FormState, Question } from "@/types/quiz";
import { updateDb } from "@/lib/db";
import { requireRole } from "@/lib/dal";

/** "Intro to Python!" -> "intro-to-python" */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-") // anything that isn't a letter/number becomes "-"
    .replace(/^-+|-+$/g, ""); // trim leading/trailing dashes
}

/** Re-render every admin page plus the student dashboard. */
function refreshAll() {
  revalidatePath("/admin", "layout");
  revalidatePath("/student");
}

/** Create a new (empty) course. */
export async function createCourse(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("admin");

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const emoji = String(formData.get("emoji") ?? "").trim() || "📘";
  const slug = slugify(title);

  if (title.length < 2 || !slug) return { error: "Please enter a course title." };

  const created = await updateDb((db) => {
    if (db.courses.some((c) => c.slug === slug)) return false;
    db.courses.push({ slug, title, description, emoji, questions: [] });
    return true;
  });

  if (!created) return { error: `A course with the URL "/quiz/${slug}" already exists.` };

  refreshAll();
  return { success: `Course "${title}" created. Now add some questions to it.` };
}

/** Add a multiple-choice question to a course. */
export async function createQuestion(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("admin");

  const courseSlug = String(formData.get("course") ?? "");
  const questionText = String(formData.get("question") ?? "").trim();
  const explanation = String(formData.get("explanation") ?? "").trim();
  const answer = Number(formData.get("answer"));

  // The form has inputs named option0, option1, option2, option3.
  // Empty ones are allowed (min 2) so a question can have 2–4 options.
  const rawOptions = [0, 1, 2, 3].map((i) => String(formData.get(`option${i}`) ?? "").trim());

  if (!questionText) return { error: "Please enter the question text." };
  if (rawOptions.filter(Boolean).length < 2) return { error: "Please fill in at least two options." };
  if (!Number.isInteger(answer) || !rawOptions[answer]) {
    return { error: "Please mark which (filled-in) option is the correct answer." };
  }

  // Remove empty options, and work out where the correct one ends up.
  const correctText = rawOptions[answer];
  const options = rawOptions.filter(Boolean);
  const answerIndex = options.indexOf(correctText);

  const added = await updateDb((db) => {
    const course = db.courses.find((c) => c.slug === courseSlug);
    if (!course) return false;
    const nextId = Math.max(0, ...course.questions.map((q) => q.id)) + 1;
    const question: Question = {
      id: nextId,
      question: questionText,
      options,
      answer: answerIndex,
      ...(explanation ? { explanation } : {}),
    };
    course.questions.push(question);
    return true;
  });

  if (!added) return { error: "Course not found." };

  refreshAll();
  return { success: "Question added." };
}

/** Delete one question. Used as a <form action={deleteQuestion}>. */
export async function deleteQuestion(formData: FormData): Promise<void> {
  await requireRole("admin");

  const courseSlug = String(formData.get("course") ?? "");
  const questionId = Number(formData.get("questionId"));

  await updateDb((db) => {
    const course = db.courses.find((c) => c.slug === courseSlug);
    if (course) course.questions = course.questions.filter((q) => q.id !== questionId);
  });

  refreshAll();
}
