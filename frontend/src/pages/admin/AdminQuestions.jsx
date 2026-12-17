// =============================================================================
// /admin/questions?course=<slug> — manage courses and questions.
//   Left column:  "New course" form
//   Right column: pick a course, add a question to it, see/delete its questions
// =============================================================================
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { del, post, useApi } from "../../api";
import FormMessage from "../../components/FormMessage";
import { CourseTabs } from "./AdminLayout";

const letter = (i) => String.fromCharCode(65 + i);

function CourseForm({ onCreated }) {
  const empty = { title: "", emoji: "", description: "" };
  const [form, setForm] = useState(empty);
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setPending(true);
    try {
      const res = await post("/admin/courses", form);
      setState({ success: res.success });
      setForm(empty);
      onCreated(res.slug);
    } catch (err) {
      setState({ error: err.message });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="title" className="label">Title</label>
        <input id="title" name="title" required placeholder="e.g. Python Basics" value={form.title} onChange={update} className="input" />
      </div>
      <div>
        <label htmlFor="emoji" className="label">Emoji (optional)</label>
        <input id="emoji" name="emoji" placeholder="🐍" maxLength={4} value={form.emoji} onChange={update} className="input" />
      </div>
      <div>
        <label htmlFor="description" className="label">Description</label>
        <textarea id="description" name="description" rows={3} value={form.description} onChange={update} className="input" />
      </div>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Creating…" : "Create course"}
      </button>
    </form>
  );
}

function QuestionForm({ courseSlug, onAdded }) {
  const empty = { question: "", options: ["", "", "", ""], answer: null, explanation: "" };
  const [form, setForm] = useState(empty);
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);

  const setOption = (i, value) => setForm({ ...form, options: form.options.map((o, j) => (j === i ? value : o)) });

  async function handleSubmit(e) {
    e.preventDefault();
    setPending(true);
    try {
      const res = await post(`/admin/courses/${courseSlug}/questions`, form);
      setState({ success: res.success });
      setForm(empty);
      onAdded();
    } catch (err) {
      setState({ error: err.message });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="question" className="label">Question</label>
        <textarea id="question" rows={2} required value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} className="input" />
      </div>

      <fieldset>
        <legend className="label">Options — select the correct one</legend>
        <div className="space-y-2">
          {form.options.map((opt, i) => (
            <div key={i} className="flex items-center gap-3">
              <input
                type="radio"
                name="answer"
                required
                checked={form.answer === i}
                onChange={() => setForm({ ...form, answer: i })}
                aria-label={`Option ${letter(i)} is correct`}
                className="h-4 w-4 accent-indigo-600"
              />
              <input
                value={opt}
                onChange={(e) => setOption(i, e.target.value)}
                placeholder={`Option ${letter(i)}${i >= 2 ? " (optional)" : ""}`}
                required={i < 2}
                className="input"
              />
            </div>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="explanation" className="label">Explanation (optional)</label>
        <input
          id="explanation"
          placeholder="Shown to students after they answer"
          value={form.explanation}
          onChange={(e) => setForm({ ...form, explanation: e.target.value })}
          className="input"
        />
      </div>

      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Adding…" : "Add question"}
      </button>
    </form>
  );
}

export default function AdminQuestions() {
  const { data, error, loading, reload } = useApi("/admin/courses");
  const [params, setParams] = useSearchParams();
  const [deleting, setDeleting] = useState(null);

  if (loading && !data) return <p className="mt-6 text-gray-500">Loading…</p>;
  if (error) return <p className="mt-6 text-red-600">{error.message}</p>;

  const courses = data.courses;
  const course = courses.find((c) => c.slug === params.get("course")) ?? courses[0];
  const select = (slug) => setParams({ course: slug });

  async function handleDelete(id) {
    setDeleting(id);
    try {
      await del(`/admin/questions/${id}`);
      await reload();
    } finally {
      setDeleting(null);
    }
  }

  return (
    <main className="mt-6 grid gap-8 lg:grid-cols-[1fr_2fr]">
      <section>
        <h2 className="text-xl font-semibold">New course</h2>
        <div className="card mt-4">
          <CourseForm
            onCreated={async (slug) => {
              await reload();
              select(slug);
            }}
          />
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Questions</h2>
        {!course ? (
          <p className="mt-4 text-gray-600 dark:text-gray-400">Create a course first.</p>
        ) : (
          <>
            <CourseTabs courses={courses} selected={course.slug} onSelect={select} showCount />

            <div className="card mt-6">
              <h3 className="mb-4 font-semibold">Add a question to {course.title}</h3>
              {/* key= resets the form when switching course */}
              <QuestionForm key={course.slug} courseSlug={course.slug} onAdded={reload} />
            </div>

            <ol className="mt-6 space-y-4">
              {course.questions.map((q, i) => (
                <li key={q.id} className="card p-4">
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-medium">
                      {i + 1}. {q.question}
                    </p>
                    <button type="button" className="btn-danger" disabled={deleting === q.id} onClick={() => handleDelete(q.id)}>
                      {deleting === q.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {q.options.map((opt, idx) => (
                      <li
                        key={idx}
                        className={idx === q.answer ? "font-semibold text-green-700 dark:text-green-400" : "text-gray-600 dark:text-gray-400"}
                      >
                        {letter(idx)}. {opt} {idx === q.answer && "✓"}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="mt-2 text-xs text-gray-500">💡 {q.explanation}</p>}
                </li>
              ))}
              {course.questions.length === 0 && <p className="text-gray-600 dark:text-gray-400">No questions in this course yet.</p>}
            </ol>
          </>
        )}
      </section>
    </main>
  );
}
