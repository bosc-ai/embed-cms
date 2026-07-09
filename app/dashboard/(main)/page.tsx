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
    include: { _count: { select: { posts: true } } },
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
          {sites.map((site) => (
            <Link
              key={site.id}
              href={`/dashboard/sites/${site.id}`}
              className="card card-pad transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ background: site.themeColor }}
                />
                <h3 className="font-semibold">{site.name}</h3>
                <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  site.verified 
                    ? "bg-green-100 text-green-800" 
                    : "bg-zinc-100 text-zinc-500"
                }`}>
                  {site.verified ? "🟢 Connected" : "⚪ Unverified"}
                </span>
              </div>
              {site.domain && (
                <p className="mt-1 text-sm text-zinc-500">{site.domain}</p>
              )}
              <p className="mt-3 text-sm text-zinc-500">
                {site._count.posts} post{site._count.posts === 1 ? "" : "s"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
