import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createSiteAction } from "@/lib/actions";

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
        <h1 className="text-2xl font-bold">Your sites</h1>
        <p className="mt-1 text-slate-600">
          A “site” is one website you publish to. Connect it once, then publish from here.
        </p>
      </div>

      {/* Create site */}
      <form
        action={createSiteAction}
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end"
      >
        <label className="flex-1">
          <span className="mb-1 block text-sm font-medium text-slate-700">Site name</span>
          <input
            name="name"
            required
            placeholder="Acme Blog"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        <label className="flex-1">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Website domain <span className="text-slate-400">(optional)</span>
          </span>
          <input
            name="domain"
            placeholder="www.acme.com"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        <button className="rounded-lg bg-brand px-5 py-2 font-semibold text-white hover:opacity-90">
          Create site
        </button>
      </form>

      {/* Sites grid */}
      {sites.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No sites yet. Create your first one above to get an embed snippet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sites.map((site) => (
            <Link
              key={site.id}
              href={`/dashboard/sites/${site.id}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand hover:shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ background: site.themeColor }}
                />
                <h3 className="font-semibold">{site.name}</h3>
              </div>
              {site.domain && (
                <p className="mt-1 text-sm text-slate-500">{site.domain}</p>
              )}
              <p className="mt-3 text-sm text-slate-600">
                {site._count.posts} post{site._count.posts === 1 ? "" : "s"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
