// =============================================================================
// The interactive quiz.
//   1. Show one question at a time. Clicking an option locks it in and reveals
//      whether it was right.
//   2. After the last question, POST all answers to the backend, which
//      calculates the official score and saves it in SQLite.
//   3. Show the score and a review of every question.
// =============================================================================
import { useState } from "react";
import { Link } from "react-router-dom";
import { post } from "../api";
import ProgressBar from "./ProgressBar";
import QuestionCard from "./QuestionCard";

export default function Quiz({ courseSlug, questions }) {
  const [current, setCurrent] = useState(0);
  // answers[i] = option index picked for question i (null = not answered yet)
  const [answers, setAnswers] = useState(() => questions.map(() => null));
  // { score, total } or { error } once submitted; null while taking the quiz
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const question = questions[current];
  const selected = answers[current];
  const isLast = current === questions.length - 1;
  const liveScore = answers.filter((a, i) => a === questions[i].answer).length;

  function handleSelect(index) {
    if (selected !== null) return; // already answered
    setAnswers((prev) => prev.map((a, i) => (i === current ? index : a)));
  }

  async function handleNext() {
    if (!isLast) {
      setCurrent((c) => c + 1);
      return;
    }
    setSaving(true);
    try {
      setResult(await post(`/quiz/${courseSlug}/submit`, { answers }));
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setSaving(false);
    }
  }

  function restart() {
    setCurrent(0);
    setAnswers(questions.map(() => null));
    setResult(null);
  }

  // ---------------------------------------------------------------- results
  if (result) {
    if (result.error) {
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
            <Link to="/student" className="btn-secondary">
              Back to dashboard
            </Link>
          </div>
        </div>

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

  // --------------------------------------------------------------- question
  return (
    <div className="mt-6">
      <ProgressBar current={current + 1} total={questions.length} />

      <div className="card mt-6">
        <QuestionCard
          key={question.id}
          question={question}
          selected={selected}
          revealed={selected !== null}
          onSelect={handleSelect}
        />

        {selected !== null && (
          <div className="mt-6 flex items-center justify-between">
            <p className="font-medium">{selected === question.answer ? "✅ Correct!" : "❌ Not quite."}</p>
            <button type="button" onClick={handleNext} disabled={saving} className="btn-primary">
              {isLast ? (saving ? "Saving…" : "See results") : "Next →"}
            </button>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-gray-500">Score so far: {liveScore}</p>
    </div>
  );
}
