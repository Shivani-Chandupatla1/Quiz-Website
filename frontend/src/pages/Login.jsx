// /login — students and admins both log in here.
// ?from=/some/page is set when a logged-out user tried to open a protected
// page, so we can send them back there afterwards.
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { redirectTarget, useAuth } from "../auth";
import FormMessage from "../components/FormMessage";
import useTitle from "../useTitle";

export default function Login() {
  useTitle("Log in");
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "" });
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setPending(true);
    setState(null);
    try {
      const user = await login(form.email, form.password);
      navigate(redirectTarget(user.role, params.get("from")), { replace: true });
    } catch (err) {
      setState({ error: err.message });
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm p-8">
      <h1 className="text-3xl font-bold">Log in</h1>
      <p className="mt-2 mb-6 text-gray-600 dark:text-gray-400">Students and admins both log in here.</p>
      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update} className="input" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required value={form.password} onChange={update} className="input" />
          </div>

          <FormMessage state={state} />

          <button type="submit" disabled={pending} className="btn-primary w-full">
            {pending ? "Logging in…" : "Log in"}
          </button>

          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            New here?{" "}
            <Link to="/signup" className="font-medium text-indigo-600 hover:underline">
              Create a student account
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
