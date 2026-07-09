"use client";

import { useActionState } from "react";
import { createSupportRequestAction } from "@/lib/actions";
import type { FormState } from "@/lib/types";

const CATEGORIES = [
  { value: "question", label: "Question" },
  { value: "bug", label: "Bug / error" },
  { value: "billing", label: "Billing" },
  { value: "other", label: "Something else" },
];

export default function SupportForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createSupportRequestAction,
    {}
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <label className="flex-1">
          <span className="label">Subject</span>
          <input
            name="subject"
            required
            placeholder="What do you need help with?"
            className="input"
          />
        </label>
        <label className="sm:w-48">
          <span className="label">Category</span>
          <select name="category" defaultValue="question" className="select">
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="label">Details</span>
        <textarea
          name="message"
          required
          rows={5}
          placeholder="Describe what's happening. Include the site or post and any error message you saw."
          className="textarea"
        />
      </label>

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.ok && state.message && (
        <p className="text-sm text-brand">{state.message}</p>
      )}

      <button type="submit" disabled={pending} className="btn btn-primary">
        {pending ? (
          <>
            <span className="spinner" /> Sending…
          </>
        ) : (
          "Send request"
        )}
      </button>
    </form>
  );
}
