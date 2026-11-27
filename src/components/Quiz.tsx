// =============================================================================
// The interactive quiz (client component — it needs useState and click handlers).
//
// Flow:
//   1. Show one question at a time. Clicking an option locks it in and reveals
//      whether it was right.
//   2. After the last question, send all answers to the `submitQuiz` Server
//      Action, which calculates the official score and saves it.
//   3. Show the score and a review of every question.
// =============================================================================
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { Question } from "@/types/quiz";
import { submitQuiz, type SubmitResult } from "@/app/actions/student";
import ProgressBar from "./ProgressBar";
import QuestionCard from "./QuestionCard";

type Props = {
  courseSlug: string;
  questions: Question[];
};

export default function Quiz({ courseSlug, questions }: Props) {
  // Index of the question currently on screen.
  const [current, setCurrent] = useState(0);
  // answers[i] = option index the user picked for question i (null = not answered yet)
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  // The server's response after submitting (null = quiz not finished yet).
  const [result, setResult] = useState<SubmitResult | null>(null);
  // isPending is true while the Server Action is running.
  const [isPending, startTransition] = useTransition();

  const question = questions[current];
  const selected = answers[current];
  const isLast = current === questions.length - 1;
  const liveScore = answers.filter((a, i) => a === questions[i].answer).length;

  /** Lock in the clicked option for the current question. */
  function handleSelect(index: number) {
    if (selected !== null) return; // already answered
    setAnswers((prev) => prev.map((a, i) => (i === current ? index : a)));
  }

  /** Go to the next question, or submit on the last one. */
  function handleNext() {
    if (!isLast) {
      setCurrent((c) => c + 1);
      return;
    }
    startTransition(async () => {
      const res = await submitQuiz(courseSlug, answers);
      setResult(res);
    });
  }

  /** Start the same quiz again from question 1. */
  function restart() {
    setCurrent(0);
    setAnswers(questions.map(() => null));
    setResult(null);
  }

  // ---------------------------------------------------------------------------
  // Results screen
  // ---------------------------------------------------------------------------
  if (result) {
    if (!result.ok) {
      return (
        <div className="card mt-8 text-center">
          <p className="text-red-600">{result.error}</p>
          <button type="button" onClick={restart} className="btn-primary mt-4">
            Try again
          </button>
        </div>
      );
    }

    const percent = Math.round((result.score / result.total) * 100);
    const message =
      percent === 100 ? "Perfect score! 🏆" : percent >= 70 ? "Great job! 🎉" : percent >= 40 ? "Not bad! 👍" : "Keep practicing! 💪";

    return (
      <div className="mt-8">
        <div className="card text-center">
          <p className="text-lg">{message}</p>
          <p className="mt-2 text-5xl font-bold text-indigo-600 dark:text-indigo-400">
            {result.score} / {result.total}
          </p>
          <p className="mt-1 text-gray-600 dark:text-gray-400">{percent}% correct · result saved ✔</p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" onClick={restart} className="btn-primary">
              Try again
            </button>
            <Link href="/student" className="btn-secondary">
              Back to dashboard
            </Link>
          </div>
        </div>

        {/* Review: every question with the right answer highlighted. */}
        <h2 className="mt-10 text-xl font-semibold">Review your answers</h2>
        <ol className="mt-4 space-y-8">
          {questions.map((q, i) => (
            <li key={q.id} className="card p-5">
              <p className="mb-3 text-sm font-medium text-gray-500">
                Question {i + 1} · {answers[i] === q.answer ? "✅ Correct" : "❌ Incorrect"}
              </p>
              <QuestionCard question={q} selected={answers[i]} revealed />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Question screen
  // ---------------------------------------------------------------------------
  return (
    <div className="mt-6">
      <ProgressBar current={current + 1} total={questions.length} />

      <div className="card mt-6">
        {/* key={question.id} makes React render a fresh card for each question. */}
        <QuestionCard
          key={question.id}
          question={question}
          selected={selected}
          revealed={selected !== null}
          onSelect={handleSelect}
        />

        {/* The Next button only appears once the question is answered. */}
        {selected !== null && (
          <div className="mt-6 flex items-center justify-between">
            <p className="font-medium">{selected === question.answer ? "✅ Correct!" : "❌ Not quite."}</p>
            <button type="button" onClick={handleNext} disabled={isPending} className="btn-primary">
              {isLast ? (isPending ? "Saving…" : "See results") : "Next →"}
            </button>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-gray-500">Score so far: {liveScore}</p>
    </div>
  );
}
