// A row of links that highlights the one for the current page.
// Used by the main Navbar and the admin sub-navigation.
// links: [{ href, label, exact }] — exact=true means "only active on exactly this path".
import { NavLink } from "react-router-dom";

export default function NavLinks({ links }) {
  return (
    <div className="flex flex-wrap gap-6">
      {links.map(({ href, label, exact }) => (
        <NavLink
          key={href}
          to={href}
          end={exact}
          className={({ isActive }) =>
            isActive
              ? "font-semibold text-indigo-600 dark:text-indigo-400"
              : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
          }
        >
          {label}
        </NavLink>
      ))}
    </div>
  );
}
