// =============================================================================
// Root layout — wraps EVERY page in the app.
// Anything here (the <html>/<body> tags, global CSS, the Navbar) appears on
// all routes. Each page's content is passed in as `children`.
// =============================================================================
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import "./globals.css";

// Default <title> and <meta description>. `template` lets pages set just their
// own name, e.g. metadata.title = "Log in" -> "Log in | Quizz".
export const metadata: Metadata = {
  title: { default: "Quizz", template: "%s | Quizz" },
  description: "A quiz app with student and admin accounts, built with Next.js and TypeScript.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        {children}
      </body>
    </html>
  );
}
