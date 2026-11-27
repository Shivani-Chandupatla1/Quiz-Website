// =============================================================================
// Admin form for creating a new course (client component).
// =============================================================================
"use client";

import { useActionState } from "react";
import { createCourse } from "@/app/actions/admin";
import FormMessage from "./FormMessage";
import SubmitButton from "./SubmitButton";

export default function CourseForm() {
  const [state, formAction] = useActionState(createCourse, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="title" className="label">Title</label>
        <input id="title" name="title" required placeholder="e.g. Python Basics" className="input" />
      </div>
      <div>
        <label htmlFor="emoji" className="label">Emoji (optional)</label>
        <input id="emoji" name="emoji" placeholder="🐍" maxLength={4} className="input" />
      </div>
      <div>
        <label htmlFor="description" className="label">Description</label>
        <textarea id="description" name="description" rows={3} className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Creating…">Create course</SubmitButton>
    </form>
  );
}
