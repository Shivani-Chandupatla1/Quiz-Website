// /quiz/:course — take the quiz for one course (enrolled students only).
import { Link, Navigate, useParams } from "react-router-dom";
import { useApi } from "../api";
import Quiz from "../components/Quiz";
import useTitle from "../useTitle";
import NotFound from "./NotFound";

export default function QuizPage() {
  const { course: slug } = useParams();
  const { data, error, loading } = useApi(`/quiz/${encodeURIComponent(slug)}`);
  useTitle(data ? `${data.course.title} Quiz` : "Quiz");

  if (loading) return <p className="p-8 text-center text-gray-500">Loading…</p>;
  if (error?.status === 404) return <NotFound title="Course not found" text="That quiz doesn't exist." back="/student" />;
  if (error?.status === 403) return <Navigate to="/student" replace />; // not enrolled
  if (error) return <p className="p-8 text-center text-red-600">{error.message}</p>;

  const { course, questions } = data;

  return (
    <main className="mx-auto max-w-2xl p-8">
      <Link to="/student" className="text-sm text-indigo-600 hover:underline">
        ← Back to dashboard
      </Link>
      <h1 className="mt-2 text-3xl font-bold">
        {course.emoji} {course.title} Quiz
      </h1>
      {questions.length === 0 ? (
        <p className="mt-6 text-gray-600 dark:text-gray-400">This course has no questions yet. Check back later!</p>
      ) : (
        <Quiz courseSlug={course.slug} questions={questions} />
      )}
    </main>
  );
}
