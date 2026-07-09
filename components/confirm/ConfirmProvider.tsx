"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export type ConfirmTone = "danger" | "default";

export type ConfirmOptions = {
  /** Heading. Defaults to "Are you sure?". */
  title?: string;
  /** Body copy explaining the consequence. */
  message: string;
  /** Confirm button label. Defaults to "Confirm". */
  confirmLabel?: string;
  /** Cancel button label. Defaults to "Cancel". */
  cancelLabel?: string;
  /** "danger" (red) for destructive actions, "default" (brand) otherwise. */
  tone?: ConfirmTone;
};

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

// Safe fallback: if the provider is somehow absent, resolve to false so no
// destructive action ever fires without an explicit confirmation.
const ConfirmContext = createContext<ConfirmFn>(async () => false);

export function useConfirm() {
  return useContext(ConfirmContext);
}

export default function ConfirmProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((v: boolean) => void) | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setOptions(opts);
    });
  }, []);

  // Open/close the native <dialog> (top layer → never clipped, focus-trapped,
  // Escape-dismissable) in sync with state.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (options && !d.open) d.showModal();
    else if (!options && d.open) d.close();
  }, [options]);

  const settle = useCallback((result: boolean) => {
    resolverRef.current?.(result);
    resolverRef.current = null;
    setOptions(null);
  }, []);

  const tone: ConfirmTone = options?.tone ?? "danger";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        className="confirm-dialog"
        aria-labelledby="confirm-title"
        onCancel={(e) => {
          // Escape key — dismiss as a "cancel".
          e.preventDefault();
          settle(false);
        }}
        onClick={(e) => {
          // Click on the backdrop (outside the card) cancels.
          if (e.target === dialogRef.current) settle(false);
        }}
      >
        {options && (
          <div className="confirm-card" role="alertdialog" aria-modal="true">
            <div className={`confirm-icon confirm-icon-${tone}`} aria-hidden>
              {tone === "danger" ? <TriangleIcon /> : <QuestionIcon />}
            </div>
            <h2 id="confirm-title" className="confirm-title">
              {options.title ?? "Are you sure?"}
            </h2>
            <p className="confirm-message">{options.message}</p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => settle(false)}
                autoFocus
              >
                {options.cancelLabel ?? "Cancel"}
              </button>
              <button
                type="button"
                className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`}
                onClick={() => settle(true)}
              >
                {options.confirmLabel ?? "Confirm"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}

function TriangleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function QuestionIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
