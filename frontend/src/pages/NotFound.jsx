import { Link } from "react-router-dom";
import useTitle from "../useTitle";

export default function NotFound({ title = "Page not found", text = "That page doesn't exist.", back = "/" }) {
  useTitle(title);
  return (
    <main className="mx-auto max-w-2xl p-8 text-center">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-gray-600 dark:text-gray-400">{text}</p>
      <Link to={back} className="mt-6 inline-block text-indigo-600 hover:underline">
        ← Go back
      </Link>
    </main>
  );
}
