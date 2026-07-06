"use client";

import { useFormStatus } from "react-dom";

export default function ConfirmButton({
  children,
  message,
  className,
  pendingText = "Deleting…",
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {pending ? (
        <>
          <span className="spinner" /> {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
