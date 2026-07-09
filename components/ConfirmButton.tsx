"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import { useConfirm, type ConfirmTone } from "@/components/confirm/ConfirmProvider";

/**
 * Submit button guarded by an in-app confirm modal (not the native
 * window.confirm popup). On confirm it programmatically submits the parent
 * <form>, and shows a pending spinner via useFormStatus while the action runs.
 */
export default function ConfirmButton({
  children,
  message,
  className,
  pendingText = "Deleting…",
  title,
  confirmLabel,
  tone = "danger",
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
  pendingText?: string;
  title?: string;
  confirmLabel?: string;
  tone?: ConfirmTone;
}) {
  const { pending } = useFormStatus();
  const confirm = useConfirm();
  const ref = useRef<HTMLButtonElement>(null);

  // Reuse the button label ("Delete", "Remove", "Log out"…) as the modal's
  // heading and confirm label when nothing more specific is provided.
  const label = typeof children === "string" ? children : undefined;

  async function handleClick() {
    const ok = await confirm({
      title: title ?? (label ? `${label}?` : "Are you sure?"),
      message,
      confirmLabel: confirmLabel ?? label ?? "Confirm",
      tone,
    });
    if (ok) ref.current?.form?.requestSubmit();
  }

  return (
    <button
      ref={ref}
      type="button"
      disabled={pending}
      className={className}
      onClick={handleClick}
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
