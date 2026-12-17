// /signup — creates a STUDENT account (the backend never assigns admin on signup).
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import FormMessage from "../components/FormMessage";
import useTitle from "../useTitle";

const FIELDS = [
  { name: "name", label: "Full name", type: "text", autoComplete: "name", minLength: 2 },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "password", label: "Password", type: "password", autoComplete: "new-password", minLength: 6 },
  { name: "confirm", label: "Confirm password", type: "password", autoComplete: "new-password", minLength: 6 },
];

export default function Signup() {
  useTitle("Sign up");
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setState(null);
    if (form.password !== form.confirm) {
      setState({ error: "Passwords do not match." });
      return;
    }
    setPending(true);
    try {
      await signup(form);
      navigate("/student", { replace: true });
    } catch (err) {
      setState({ error: err.message });
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="text-3xl font-bold">Create an account</h1>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">Sign up as a student to enroll in courses and take quizzes.</p>
      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          {FIELDS.map(({ name, label, ...rest }) => (
            <div key={name}>
              <label htmlFor={name} className="label">{label}</label>
              <input
                id={name}
                name={name}
                required
                {...rest}
                value={form[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                className="input"
              />
            </div>
          ))}

          <FormMessage state={state} />

          <button type="submit" disabled={pending} className="btn-primary w-full">
            {pending ? "Creating account…" : "Sign up"}
          </button>

          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-indigo-600 hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
