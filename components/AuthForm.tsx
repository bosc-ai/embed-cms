"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signupAction, loginAction } from "@/lib/actions";
import type { FormState } from "@/lib/types";
import Logo from "@/components/Logo";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "signup" ? signupAction : loginAction;
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    {}
  );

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

        <form action={formAction} className="mt-6 space-y-4">
          {mode === "signup" && (
            <Field label="Name" name="name" type="text" placeholder="Jane Doe" />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            placeholder="you@company.com"
            required
          />
          <Field
            label="Password"
            name="password"
            type="password"
            placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"}
            required
          />

          {state.error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          )}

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
            <Link href="/login" className="font-medium text-brand">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/signup" className="font-medium text-brand">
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
