// =============================================================================
// Top navigation bar (server component).
// It reads the logged-in user on the server and shows different links for:
//   - visitors (Home, About, Log in, Sign up)
//   - students (Home, Dashboard, About + Log out)
//   - admins   (Home, Admin, Results, Questions + Log out)
// =============================================================================
import Link from "next/link";
import { getCurrentUser } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import NavLinks, { type NavLink } from "./NavLinks";

export default async function Navbar() {
  const user = await getCurrentUser();

  let links: NavLink[] = [{ href: "/", label: "Home", exact: true }];
  if (user?.role === "admin") {
    links = [...links, { href: "/admin", label: "Admin" }];
  } else if (user?.role === "student") {
    links = [...links, { href: "/student", label: "Dashboard" }];
  }
  links.push({ href: "/about", label: "About" });

  return (
    <nav className="border-b border-gray-200 dark:border-gray-800">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 p-4">
        <Link href="/" className="text-lg font-bold">
          🧠 Quizz
        </Link>

        <div className="flex flex-wrap items-center gap-6">
          <NavLinks links={links} />

          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">
                {user.name}
                <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {user.role}
                </span>
              </span>
              {/* Logging out is a Server Action, so it's a form with a button. */}
              <form action={logout}>
                <button type="submit" className="btn-secondary px-3 py-1 text-sm">
                  Log out
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className="btn-secondary px-3 py-1 text-sm">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary px-3 py-1 text-sm">
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
