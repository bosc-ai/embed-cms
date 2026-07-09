import { requireAccount } from "@/lib/account";
import { can } from "@/lib/roles";
import SiteCard from "@/components/SiteCard";
import PlanSummary from "@/components/PlanSummary";
import { prisma } from "@/lib/db";
import { createSiteAction } from "@/lib/actions";
import SubmitButton from "@/components/SubmitButton";

export default async function DashboardPage() {
  const account = await requireAccount();
  const canCreate = can(account.role, "create_sites");
  const [sites, teamUsed] = await Promise.all([
    prisma.site.findMany({
      where: { userId: account.ownerId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { posts: true } },
        // Just enough to know whether anything has actually been published.
        posts: { where: { status: "published" }, select: { id: true }, take: 1 },
      },
    }),
    prisma.membership.count({
      where: { ownerId: account.ownerId, status: "active" },
    }),
  ]);
  const postsUsed = sites.reduce((n, s) => n + s._count.posts, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-800">
          {account.isMember ? "Workspace sites" : "Your sites"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          A site is one website you publish to. Connect it once, then publish from here.
        </p>
      </div>

      <PlanSummary
        plan={account.plan}
        cycle={account.billingCycle}
        sitesUsed={sites.length}
        postsUsed={postsUsed}
        teamUsed={teamUsed}
        isMember={account.isMember}
        isPlatformAdmin={account.isPlatformAdmin}
      />

      {/* Create site */}
      {canCreate && (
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
      )}

      {/* Sites grid */}
      {sites.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[var(--border)] p-12 text-center text-sm text-zinc-500">
          {canCreate
            ? "No sites yet. Create your first one above to get an embed snippet."
            : "No sites in this workspace yet."}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sites.map((site) => (
            <SiteCard
              key={site.id}
              site={{
                id: site.id,
                name: site.name,
                themeColor: site.themeColor,
                domain: site.domain,
                blogBaseUrl: site.blogBaseUrl,
                customDomain: site.customDomain,
                verified: site.verified,
                totalPosts: site._count.posts,
                hasPublished: site.posts.length > 0,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
