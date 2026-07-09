"use client";

import { useActionState } from "react";
import { acceptInviteAction } from "@/lib/actions";
import type { FormState } from "@/lib/types";

export default function AcceptInvite({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    acceptInviteAction,
    {}
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? (
          <>
            <span className="spinner" /> Joining…
          </>
        ) : (
          "Accept & join workspace"
        )}
      </button>
      {state.error && (
        <p role="alert" className="text-center text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
