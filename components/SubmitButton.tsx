"use client";

import { useFormStatus } from "react-dom";

/**
 * Submit button that shows an instant spinner + pending label while its parent
 * <form> server action is in flight. Gives immediate feedback on click.
 */
export default function SubmitButton({
  children,
  pendingText,
  className = "btn btn-primary",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? (
        <>
          <span className="spinner" /> {pendingText ?? "Working…"}
        </>
      ) : (
        children
      )}
    </button>
  );
}
