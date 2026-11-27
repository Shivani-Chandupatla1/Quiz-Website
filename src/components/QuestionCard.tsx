// =============================================================================
// Displays one question and its options as buttons.
// Used in two places:
//   - while taking the quiz (revealed=false until an option is clicked)
//   - on the results review (revealed=true, no click handler)
// After revealing: correct option = green, the wrong pick = red, others faded.
// =============================================================================
import type { Question } from "@/types/quiz";

type Props = {
  question: Question;
  selected: number | null;
  /** When true, the correct/incorrect answers are highlighted and options are locked */
  revealed: boolean;
  onSelect?: (index: number) => void;
};

export default function QuestionCard({ question, selected, revealed, onSelect }: Props) {
  /** Pick the Tailwind classes for an option button based on its state. */
  function optionClass(index: number) {
    const base = "w-full rounded-lg border px-4 py-3 text-left transition";
    if (!revealed) {
      return `${base} border-gray-300 hover:border-indigo-500 hover:bg-indigo-50 dark:border-gray-700 dark:hover:bg-indigo-950`;
    }
    if (index === question.answer) {
      return `${base} border-green-500 bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-200`;
    }
    if (index === selected) {
      return `${base} border-red-500 bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-200`;
    }
    return `${base} border-gray-200 opacity-60 dark:border-gray-800`;
  }

  return (
    <div>
      <h2 className="text-xl font-semibold">{question.question}</h2>
      <ul className="mt-5 space-y-3">
        {question.options.map((option, index) => (
          <li key={index}>
            <button
              type="button"
              className={optionClass(index)}
              disabled={revealed}
              onClick={() => onSelect?.(index)}
            >
              {/* 65 is the char code for "A", so options are labelled A, B, C, D */}
              <span className="mr-3 font-mono text-sm text-gray-500">
                {String.fromCharCode(65 + index)}.
              </span>
              {option}
            </button>
          </li>
        ))}
      </ul>
      {revealed && question.explanation && (
        <p className="mt-4 rounded-lg bg-gray-100 p-3 text-sm text-gray-700 dark:bg-gray-900 dark:text-gray-300">
          💡 {question.explanation}
        </p>
      )}
    </div>
  );
}
