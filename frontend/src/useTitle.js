import { useEffect } from "react";

/** Sets the browser tab title, e.g. useTitle("Log in") -> "Log in | Quizz". */
export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Quizz` : "Quizz";
  }, [title]);
}
