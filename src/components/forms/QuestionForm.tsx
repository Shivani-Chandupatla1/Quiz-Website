// =============================================================================
// Admin form for adding a multiple-choice question (client component).
// Four option inputs (option0..option3); the radio button next to each one
// marks the correct answer. React resets the form automatically after the
// Server Action finishes, ready for the next question.
// =============================================================================
"use client";

import { useActionState } from "react";
import { createQuestion } from "@/app/actions/admin";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

export default function QuestionForm({ courseSlug }: { courseSlug: string }) {
  const [state, formAction] = useActionState(createQuestion, undefined);

  return (
    <form action={formAction} className="space-y-4">
      {/* Which course this question belongs to. */}
      <input type="hidden" name="course" value={courseSlug} />

      <div>
        <label htmlFor="question" className="label">Question</label>
        <textarea id="question" name="question" rows={2} required className="input" />
      </div>

      <fieldset>
        <legend className="label">Options — select the correct one</legend>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <input
                type="radio"
                name="answer"
                value={i}
                required
                aria-label={`Option ${String.fromCharCode(65 + i)} is correct`}
                className="h-4 w-4 accent-indigo-600"
              />
              <input
                name={`option${i}`}
                placeholder={`Option ${String.fromCharCode(65 + i)}${i >= 2 ? " (optional)" : ""}`}
                required={i < 2}
                className="input"
              />
            </div>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="explanation" className="label">Explanation (optional)</label>
        <input id="explanation" name="explanation" placeholder="Shown to students after they answer" className="input" />
      </div>

      <FormMessage state={state} />
      <SubmitButton pendingText="Adding…">Add question</SubmitButton>
    </form>
  );
}
