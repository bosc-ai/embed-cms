"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signupAction, loginAction } from "@/lib/actions";
import type { FormState } from "@/lib/types";
import Logo from "@/components/Logo";

export default function AuthForm({
  mode,
  next,
}: {
  mode: "login" | "signup";
  next?: string;
}) {
  const action = mode === "signup" ? signupAction : loginAction;
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    {}
  );
  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="mx-auto mt-20 w-full max-w-sm px-6">
      <Link
        href="/"
        className="flex items-center justify-center gap-2 text-lg font-bold tracking-tight"
      >
        <Logo size={30} />
        <span>
          Embed<span className="text-brand">CMS</span>
        </span>
      </Link>

      <div className="card mt-6 p-7">
        <h1 className="text-center text-xl font-bold">
          {mode === "signup" ? "Create your account" : "Welcome back"}
        </h1>

        {/* Error banner — announced to screen readers, keeps its space-less
            layout stable, and never leaks which field was wrong on login. */}
        {state.error && (
          <div
            role="alert"
            aria-live="assertive"
            className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              className="mt-0.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{state.error}</span>
          </div>
        )}

        <form action={formAction} className="mt-5 space-y-4">
          {next && <input type="hidden" name="next" value={next} />}
          {mode === "signup" && (
            <Field
              label="Name"
              name="name"
              type="text"
              placeholder="Jane Doe"
              autoComplete="name"
              defaultValue={state.name ?? ""}
            />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            required
            defaultValue={state.email ?? ""}
          />
          <PasswordField
            name="password"
            placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={mode === "signup" ? 8 : undefined}
          />

          <button type="submit" disabled={pending} className="btn btn-primary w-full">
            {pending ? (
              <>
                <span className="spinner" /> Please wait…
              </>
            ) : mode === "signup" ? (
              "Create account"
            ) : (
              "Log in"
            )}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-zinc-500">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href={`/login${nextQuery}`} className="font-medium text-brand">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href={`/signup${nextQuery}`} className="font-medium text-brand">
              Create an account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input {...props} className="input" />
    </label>
  );
}

function PasswordField({
  name,
  placeholder,
  autoComplete,
  minLength,
}: {
  name: string;
  placeholder?: string;
  autoComplete: string;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  const [capsOn, setCapsOn] = useState(false);

  function trackCaps(e: React.KeyboardEvent<HTMLInputElement>) {
    // getModifierState isn't in older lib typings for React's synthetic event.
    const on = e.getModifierState?.("CapsLock");
    if (typeof on === "boolean") setCapsOn(on);
  }

  return (
    <label className="block">
      <span className="label">Password</span>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          name={name}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          onKeyUp={trackCaps}
          onKeyDown={trackCaps}
          onBlur={() => setCapsOn(false)}
          className="input pr-11"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          title={show ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400 transition hover:text-zinc-700"
        >
          {show ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {capsOn && (
        <span className="mt-1 flex items-center gap-1 text-xs text-amber-600">
          <svg
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3 4 11h4v6h8v-6h4z" />
          </svg>
          Caps Lock is on
        </span>
      )}
    </label>
  );
}

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20C5 20 1 12 1 12a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}
