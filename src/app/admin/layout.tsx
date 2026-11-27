// =============================================================================
// Layout shared by every /admin/* page: a heading and a sub-navigation bar.
//
// NOTE: we deliberately do NOT rely on this layout for security. Layouts don't
// re-run on every client-side navigation, so each admin page (and each admin
// Server Action) calls requireRole("admin") itself.
// =============================================================================
import type { Metadata } from "next";
import NavLinks from "@/components/NavLinks";

export const metadata: Metadata = { title: "Admin" };

const adminLinks = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/results", label: "Results" },
  { href: "/admin/questions", label: "Courses & Questions" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl p-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Admin panel</p>
      <div className="mt-2 border-b border-gray-200 pb-3 dark:border-gray-800">
        <NavLinks links={adminLinks} />
      </div>
      {children}
    </div>
  );
}
