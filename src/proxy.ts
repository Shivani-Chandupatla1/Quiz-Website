// =============================================================================
// Proxy (called "middleware" before Next.js 16).
//
// Runs BEFORE every matching request reaches a page. We use it for fast,
// cookie-only redirects:
//   - not logged in + protected page     -> /login?from=<page>
//   - logged in + /login or /signup      -> their dashboard
//   - student trying to open /admin/...  -> /student
//   - admin trying to open /student or /quiz -> /admin
//
// This is an *optimistic* check (no database lookup, to stay fast). Pages and
// Server Actions still verify the user properly via src/lib/dal.ts.
// =============================================================================
import { NextResponse, type NextRequest } from "next/server";
import { decodeSession, SESSION_COOKIE } from "@/lib/session";

const ADMIN_ROUTES = ["/admin"];
const STUDENT_ROUTES = ["/student", "/quiz"];
const AUTH_ROUTES = ["/login", "/signup"];

/** True if `path` is `prefix` itself or something below it (e.g. /admin/results). */
function matches(path: string, prefixes: string[]) {
  return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  const home = session?.role === "admin" ? "/admin" : "/student";

  const isAdminRoute = matches(path, ADMIN_ROUTES);
  const isStudentRoute = matches(path, STUDENT_ROUTES);

  // 1. Protected page but no valid session -> send to login, remembering where they wanted to go.
  if ((isAdminRoute || isStudentRoute) && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", path);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Already logged in -> no need to see login/signup.
  if (session && matches(path, AUTH_ROUTES)) {
    return NextResponse.redirect(new URL(home, request.url));
  }

  // 3. Wrong role for this area -> send to their own dashboard.
  if (session && isAdminRoute && session.role !== "admin") {
    return NextResponse.redirect(new URL("/student", request.url));
  }
  if (session && isStudentRoute && session.role !== "student") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // 4. Otherwise let the request through.
  return NextResponse.next();
}

// Only run the proxy on pages that need it (skips images, CSS, JS files, etc).
export const config = {
  matcher: ["/admin/:path*", "/student/:path*", "/quiz/:path*", "/login", "/signup"],
};
