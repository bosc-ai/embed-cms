import type { CSSProperties } from "react";
import Link from "next/link";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  adminRespondSupportAction,
  adminSetSupportStatusAction,
} from "@/lib/actions";
import SubmitButton from "@/components/SubmitButton";

const STATUS_BADGE: Record<string, string> = {
  open: "badge-amber",
  in_progress: "badge-sky",
  resolved: "badge-green",
};
const STATUS_LABEL: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
};
const CATEGORY_LABEL: Record<string, string> = {
  question: "Question",
  bug: "Bug / error",
  billing: "Billing",
  other: "Other",
};

type Req = {
  id: string;
  subject: string;
  message: string;
  category: string;
  status: string;
  response: string | null;
  createdAt: Date;
  userId: string;
  user: { email: string; name: string | null };
};

function Ticket({ r, i = 0 }: { r: Req; i?: number }) {
  return (
    <article className="reveal card card-pad space-y-4" style={{ "--i": i } as CSSProperties}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-zinc-800">{r.subject}</h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            <Link href={`/admin/users/${r.userId}`} className="text-brand hover:underline">
              {r.user.email}
            </Link>{" "}
            · {CATEGORY_LABEL[r.category] ?? r.category} ·{" "}
            {r.createdAt.toLocaleDateString()}
          </p>
        </div>
        <span className={`badge ${STATUS_BADGE[r.status] ?? "badge-zinc"}`}>
          {STATUS_LABEL[r.status] ?? r.status}
        </span>
      </div>

      <p className="whitespace-pre-wrap rounded-xl bg-zinc-50 p-4 text-sm text-zinc-700">
        {r.message}
      </p>

      <form action={adminRespondSupportAction} className="space-y-2">
        <input type="hidden" name="id" value={r.id} />
        <label className="label">Reply</label>
        <textarea
          name="response"
          rows={3}
          defaultValue={r.response ?? ""}
          placeholder="Write a reply. Sending marks the ticket resolved."
          className="textarea"
        />
        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton pendingText="Sending…" className="btn btn-primary btn-sm">
            Send reply &amp; resolve
          </SubmitButton>
          <StatusButton id={r.id} status="in_progress" label="Mark in progress" />
          <StatusButton id={r.id} status="open" label="Reopen" />
        </div>
      </form>
    </article>
  );
}

function StatusButton({
  id,
  status,
  label,
}: {
  id: string;
  status: string;
  label: string;
}) {
  return (
    <form action={adminSetSupportStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton pendingText="…" className="btn btn-ghost btn-sm text-zinc-600">
        {label}
      </SubmitButton>
    </form>
  );
}

export default async function AdminSupportPage() {
  await requireSuperAdmin();
  const requests = await prisma.supportRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: { select: { email: true, name: true } } },
  });

  const active = requests.filter((r) => r.status !== "resolved");
  const resolved = requests.filter((r) => r.status === "resolved");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Support inbox</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Requests from every account. Replies appear on the user&apos;s Help page.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Needs attention ({active.length})
        </h2>
        {active.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[var(--border)] p-12 text-center">
            <CheckCircleIcon size={28} weight="duotone" className="text-brand" />
            <p className="text-sm text-zinc-500">Inbox zero. Nothing waiting on you.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {active.map((r, i) => (
              <Ticket key={r.id} r={r} i={i} />
            ))}
          </div>
        )}
      </section>

      {resolved.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
            Resolved ({resolved.length})
          </h2>
          <div className="space-y-4">
            {resolved.map((r, i) => (
              <Ticket key={r.id} r={r} i={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
