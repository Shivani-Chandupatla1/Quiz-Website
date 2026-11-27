// =============================================================================
// Shared TypeScript types for the whole app.
// Everything stored in the JSON database (src/lib/db.ts) is described here.
// =============================================================================

/** The two kinds of accounts. Admins manage content; students take quizzes. */
export type Role = "admin" | "student";

/** A user record exactly as it is stored in the database. */
export type User = {
  id: string;
  name: string;
  email: string; // always stored lower-case so lookups are case-insensitive
  passwordHash: string; // "salt:hash" produced by src/lib/password.ts — never the plain password
  role: Role;
  createdAt: string; // ISO date string
};

/** A user that is safe to send to the browser (no password hash). */
export type PublicUser = Omit<User, "passwordHash">;

/** One multiple-choice question. */
export type Question = {
  id: number; // unique within its course
  question: string;
  options: string[];
  /** Index into `options` of the correct answer */
  answer: number;
  explanation?: string; // optional text shown after answering
};

/** A course (topic) that students can enroll in. Each course has its own quiz. */
export type Course = {
  slug: string; // URL-friendly id, e.g. "javascript" -> /quiz/javascript
  title: string;
  description: string;
  emoji: string;
  questions: Question[];
};

/** Links a student to a course they joined. */
export type Enrollment = {
  userId: string;
  courseSlug: string;
  enrolledAt: string;
};

/** One completed quiz attempt by a student. */
export type QuizResult = {
  id: string;
  userId: string;
  courseSlug: string;
  score: number; // number of correct answers (calculated on the server)
  total: number; // number of questions in the attempt
  answers: (number | null)[]; // the option index the student picked for each question
  submittedAt: string;
};

/** Shape of the whole data/db.json file. */
export type Database = {
  users: User[];
  courses: Course[];
  enrollments: Enrollment[];
  results: QuizResult[];
};

/**
 * Value returned by server actions that are used with React's `useActionState`.
 * The form shows `error` in red or `success` in green.
 */
export type FormState = { error?: string; success?: string } | undefined;
