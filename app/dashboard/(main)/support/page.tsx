import type { CSSProperties } from "react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import SupportForm from "@/components/support/SupportForm";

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

export default async function SupportPage() {
  const user = await requireUser();
  const requests = await prisma.supportRequest.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-800">
          Help &amp; support
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Hit a bug or a wall? Send it here and we&apos;ll reply on this page.
        </p>
      </div>

      <section className="card card-pad">
        <h2 className="font-semibold">New request</h2>
        <p className="mt-0.5 mb-4 text-sm text-zinc-500">
          The more detail you give, the faster we can help.
        </p>
        <SupportForm />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Your requests
        </h2>
        {requests.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--border)] p-10 text-center text-sm text-zinc-500">
            No requests yet. Anything you send will show up here with our reply.
          </p>
        ) : (
          <div className="space-y-3">
            {requests.map((r, i) => (
              <article
                key={r.id}
                className="reveal card card-pad space-y-3"
                style={{ "--i": i } as CSSProperties}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-zinc-800">{r.subject}</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {CATEGORY_LABEL[r.category] ?? r.category} ·{" "}
                      {r.createdAt.toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`badge ${STATUS_BADGE[r.status] ?? "badge-zinc"}`}>
                    {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-zinc-600">{r.message}</p>
                {r.response && (
                  <div className="rounded-xl border border-brand/20 bg-brand/5 p-4">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-brand">
                      Reply from support
                    </p>
                    <p className="whitespace-pre-wrap text-sm text-zinc-700">
                      {r.response}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
