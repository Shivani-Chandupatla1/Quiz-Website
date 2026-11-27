// =============================================================================
// A row of links that highlights the one for the current page.
// Must be a client component because usePathname() reads the browser URL.
// Used by the main Navbar and the admin sub-navigation.
// =============================================================================
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = {
  href: string;
  label: string;
  /** true = only active on exactly this path (e.g. "/" or "/admin") */
  exact?: boolean;
};

export default function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap gap-6">
      {links.map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={
              active
                ? "font-semibold text-indigo-600 dark:text-indigo-400"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
            }
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
