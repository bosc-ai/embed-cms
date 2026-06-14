"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signupAction, loginAction } from "@/lib/actions";
import type { FormState } from "@/lib/types";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "signup" ? signupAction : loginAction;
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    {}
  );

  return (
    <div className="mx-auto mt-16 w-full max-w-sm px-6">
      <Link href="/" className="block text-center text-lg font-bold tracking-tight">
        Embed<span className="text-brand">CMS</span>
      </Link>
      <h1 className="mt-6 text-center text-2xl font-bold">
        {mode === "signup" ? "Create your account" : "Welcome back"}
      </h1>

      <form action={formAction} className="mt-8 space-y-4">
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

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:opacity-90 disabled:opacity-60"
        >
          {pending
            ? "Please wait…"
            : mode === "signup"
            ? "Create account"
            : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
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
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <input
        {...props}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
      />
    </label>
  );
}
