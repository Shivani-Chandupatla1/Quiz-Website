// =============================================================================
// /quiz — there's no standalone quiz list any more: students pick courses on
// their dashboard. This page just forwards there.
// =============================================================================
import { redirect } from "next/navigation";

export default function QuizIndexPage() {
  redirect("/student");
}
