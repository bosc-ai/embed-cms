import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createSiteAction } from "@/lib/actions";
import SubmitButton from "@/components/SubmitButton";

export default async function DashboardPage() {
  const user = await requireUser();
  const sites = await prisma.site.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { posts: true } },
      // Just enough to know whether anything has actually been published.
      posts: { where: { status: "published" }, select: { id: true }, take: 1 },
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-800">Your sites</h1>
        <p className="mt-1 text-sm text-zinc-500">
          A site is one website you publish to. Connect it once, then publish from here.
        </p>
      </div>

      {/* Create site */}
      <form
        action={createSiteAction}
        className="card card-pad flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <label className="flex-1">
          <span className="label">Site name</span>
          <input name="name" required placeholder="Acme Blog" className="input" />
        </label>
        <label className="flex-1">
          <span className="label">
            Website domain <span className="hint">(optional)</span>
          </span>
          <input name="domain" placeholder="www.acme.com" className="input" />
        </label>
        <SubmitButton pendingText="Creating…">Create site</SubmitButton>
      </form>

      {/* Sites grid */}
      {sites.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--border)] p-12 text-center text-sm text-zinc-500">
          No sites yet. Create your first one above to get an embed snippet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sites.map((site) => {
            // Real setup checklist, computed from the site's own state.
            const steps = [
              { label: "Site created", done: true },
              {
                label: "Add your website domain",
                done: Boolean(site.domain || site.blogBaseUrl || site.customDomain),
              },
              { label: "Install & verify the embed", done: site.verified },
              { label: "Publish your first post", done: site.posts.length > 0 },
            ];
            const doneCount = steps.filter((s) => s.done).length;
            const allDone = doneCount === steps.length;
            const remaining = steps.length - doneCount;
            const pct = Math.round((doneCount / steps.length) * 100);

            return (
              <Link
                key={site.id}
                href={`/dashboard/sites/${site.id}`}
                className="card card-pad transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full" style={{ background: site.themeColor }} />
                  <h3 className="font-semibold">{site.name}</h3>
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      allDone ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {allDone ? "✓ Ready" : `Setup ${doneCount}/${steps.length}`}
                  </span>
                </div>

                {site.domain && <p className="mt-1 text-sm text-zinc-500">{site.domain}</p>}

                {/* Progress bar */}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Checklist: done vs. pending, so it's obvious what to do next */}
                <ul className="mt-3 space-y-1.5">
                  {steps.map((s) => (
                    <li key={s.label} className="flex items-center gap-2 text-xs">
                      {s.done ? (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </span>
                      ) : (
                        <span className="h-4 w-4 shrink-0 rounded-full border-2 border-zinc-300" />
                      )}
                      <span className={s.done ? "text-zinc-500" : "font-semibold text-zinc-700"}>
                        {s.label}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="mt-3 text-xs text-zinc-400">
                  {site._count.posts} post{site._count.posts === 1 ? "" : "s"} ·{" "}
                  {allDone ? "all set" : `${remaining} step${remaining === 1 ? "" : "s"} left`}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
