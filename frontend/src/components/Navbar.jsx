// =============================================================================
// Top navigation bar. Shows different links for:
//   - visitors (Home, About, Log in, Sign up)
//   - students (Home, Dashboard, About + Log out)
//   - admins   (Home, Admin, About + Log out)
// =============================================================================
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import NavLinks from "./NavLinks";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [{ href: "/", label: "Home", exact: true }];
  if (user?.role === "admin") links.push({ href: "/admin", label: "Admin" });
  else if (user?.role === "student") links.push({ href: "/student", label: "Dashboard" });
  links.push({ href: "/about", label: "About" });

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <nav className="border-b border-gray-200 dark:border-gray-800">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 p-4">
        <Link to="/" className="text-lg font-bold">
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
              <button type="button" onClick={handleLogout} className="btn-secondary px-3 py-1 text-sm">
                Log out
              </button>
            </div>
          ) : user === null ? (
            <div className="flex items-center gap-3">
              <Link to="/login" className="btn-secondary px-3 py-1 text-sm">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary px-3 py-1 text-sm">
                Sign up
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
