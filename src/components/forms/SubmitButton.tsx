// =============================================================================
// A submit button that disables itself and changes its label while the
// surrounding <form>'s Server Action is running (prevents double submits).
// =============================================================================
"use client";

import { useFormStatus } from "react-dom";

type Props = {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
};

export default function SubmitButton({ children, pendingText = "Please wait…", className = "btn-primary" }: Props) {
  // useFormStatus reads the state of the nearest parent <form>.
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : children}
    </button>
  );
}
