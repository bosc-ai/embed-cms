"use client";

import { useActionState } from "react";
import { inviteMemberAction } from "@/lib/actions";
import { ASSIGNABLE_ROLES, ROLE_BLURB, ROLE_LABEL } from "@/lib/roles";
import type { FormState } from "@/lib/types";

export default function InviteForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    inviteMemberAction,
    {}
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="label">Email address</span>
          <input
            name="email"
            type="email"
            required
            placeholder="teammate@company.com"
            defaultValue={state.error ? state.email ?? "" : ""}
            className="input"
          />
        </label>
        <label className="sm:w-44">
          <span className="label">Role</span>
          <select name="role" defaultValue="developer" className="select">
            {ASSIGNABLE_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? (
            <>
              <span className="spinner" /> Inviting…
            </>
          ) : (
            "Send invite"
          )}
        </button>
      </div>

      <p className="text-xs text-zinc-500">
        {ASSIGNABLE_ROLES.map((r) => `${ROLE_LABEL[r]} — ${ROLE_BLURB[r]}`).join("   ·   ")}
      </p>

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.ok && state.message && (
        <p className="text-sm text-brand">{state.message} Share the invite link below.</p>
      )}
    </form>
  );
}
