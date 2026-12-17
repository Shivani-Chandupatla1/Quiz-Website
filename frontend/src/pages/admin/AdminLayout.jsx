// Layout shared by every /admin/* page: a heading and a sub-navigation bar.
// <Outlet /> is where the selected admin page renders.
import { Outlet } from "react-router-dom";
import NavLinks from "../../components/NavLinks";
import useTitle from "../../useTitle";

const adminLinks = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/results", label: "Results" },
  { href: "/admin/questions", label: "Courses & Questions" },
];

export default function AdminLayout() {
  useTitle("Admin");
  return (
    <div className="mx-auto max-w-5xl p-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Admin panel</p>
      <div className="mt-2 border-b border-gray-200 pb-3 dark:border-gray-800">
        <NavLinks links={adminLinks} />
      </div>
      <Outlet />
    </div>
  );
}

/** Pill-shaped course picker used on the Results and Questions pages. */
export function CourseTabs({ courses, selected, onSelect, showCount = false }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {courses.map((c) => (
        <button
          key={c.slug}
          type="button"
          onClick={() => onSelect(c.slug)}
          className={`rounded-full border px-4 py-1 text-sm ${
            c.slug === selected
              ? "border-indigo-600 bg-indigo-600 text-white"
              : "border-gray-300 hover:border-indigo-500 dark:border-gray-700"
          }`}
        >
          {c.emoji} {c.title}
          {showCount && ` (${c.questionCount})`}
        </button>
      ))}
    </div>
  );
}

export function StatTile({ label, value, big = false }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`mt-1 font-bold ${big ? "text-3xl" : "text-2xl"}`}>{value}</p>
    </div>
  );
}
