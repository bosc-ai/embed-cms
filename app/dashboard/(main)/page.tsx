import Link from "next/link";
import { requireAccount } from "@/lib/account";
import { can } from "@/lib/roles";
import { PLANS, limitText } from "@/lib/plans";
import SiteCard from "@/components/SiteCard";
import SubmitButton from "@/components/SubmitButton";
import { prisma } from "@/lib/db";
import { createSiteAction } from "@/lib/actions";

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="rounded-[10px] border border-[#e4e4e7] bg-white p-4">
      <p className="text-[12px] font-semibold text-[#71717a]">{label}</p>
      <p className="mt-1.5 num text-[26px] font-bold tracking-[-0.02em] text-[#18181b]">{value}</p>
      {sub && <p className="mt-1.5 text-[11.5px] text-[#a1a1aa]">{sub}</p>}
    </div>
  );
}

function UsageBar({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const unlimited = limit === null;
  const pct = unlimited ? 100 : Math.min(100, Math.round((used / Math.max(1, limit!)) * 100));
  return (
    <div className="flex min-w-[150px] flex-1 items-center gap-2">
      <span className="w-11 text-[11.5px] text-[#71717a]">{label}</span>
      <span className="block h-[5px] flex-1 overflow-hidden rounded-full bg-[#ececec]">
        <span
          className="block h-full rounded-full bg-brand"
          style={{ width: `${pct}%`, opacity: unlimited ? 0.25 : 1 }}
        />
      </span>
      <span className="num text-[11px] text-[#71717a]">
        {used}/{limitText(limit)}
      </span>
    </div>
  );
}

export default async function DashboardOverview() {
  const account = await requireAccount();
  const ownerId = account.ownerId;
  const canCreate = can(account.role, "create_sites");
  const canManageTeam = can(account.role, "manage_team");

  const [sites, teamUsed, statusGroups, recentPosts] = await Promise.all([
    prisma.site.findMany({
      where: { userId: ownerId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        themeColor: true,
        domain: true,
        blogBaseUrl: true,
        customDomain: true,
        verified: true,
      },
    }),
    prisma.membership.count({ where: { ownerId, status: "active" } }),
    prisma.post.groupBy({
      by: ["siteId", "status"],
      where: { site: { userId: ownerId } },
      _count: { _all: true },
    }),
    prisma.post.findMany({
      where: { site: { userId: ownerId } },
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: {
        id: true,
        title: true,
        status: true,
        siteId: true,
        site: { select: { id: true, name: true, themeColor: true } },
      },
    }),
  ]);

  const liveBySite = new Map<string, number>();
  const draftBySite = new Map<string, number>();
  for (const g of statusGroups) {
    (g.status === "published" ? liveBySite : draftBySite).set(g.siteId, g._count._all);
  }
  const totalLive = [...liveBySite.values()].reduce((a, b) => a + b, 0);
  const totalDrafts = [...draftBySite.values()].reduce((a, b) => a + b, 0);

  const limits = PLANS[account.plan].limits;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold tracking-[-0.02em] text-[#18181b]">Overview</h1>
          <p className="mt-0.5 text-[13px] text-[#71717a]">
            {account.isMember ? "Workspace" : "All sites"} · {sites.length}{" "}
            {sites.length === 1 ? "site" : "sites"}
          </p>
        </div>
        <div className="flex gap-2.5">
          {canManageTeam && (
            <Link href="/dashboard/team" className="btn btn-secondary btn-sm">
              Invite teammate
            </Link>
          )}
          {sites.length > 0 && (
            <Link href={`/dashboard/sites/${sites[0].id}/posts/new`} className="btn btn-primary btn-sm">
              + New post
            </Link>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Stat label="Sites" value={sites.length} />
        <Stat label="Live posts" value={totalLive} sub={`across ${sites.length} ${sites.length === 1 ? "site" : "sites"}`} />
        <Stat label="Drafts" value={totalDrafts} />
        <Stat
          label="Team"
          value={
            <>
              {teamUsed + 1}
              {limits.teamMembers !== null && (
                <span className="text-[14px] font-medium text-[#a1a1aa]"> / {limits.teamMembers + 1}</span>
              )}
            </>
          }
        />
      </div>

      {/* Sites */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {sites.map((s) => (
          <SiteCard
            key={s.id}
            site={{
              id: s.id,
              name: s.name,
              themeColor: s.themeColor,
              domain: s.domain,
              blogBaseUrl: s.blogBaseUrl,
              customDomain: s.customDomain,
              verified: s.verified,
              liveCount: liveBySite.get(s.id) ?? 0,
              draftCount: draftBySite.get(s.id) ?? 0,
            }}
          />
        ))}
        {canCreate && (
          <form
            action={createSiteAction}
            className="flex flex-col justify-center gap-2.5 rounded-xl border border-dashed border-[#d4d4d8] p-[18px] transition hover:border-[#a1a1aa]"
          >
            <p className="text-[13px] font-semibold text-[#18181b]">+ New site</p>
            <input name="name" required placeholder="Site name" className="input py-1.5 text-[13px]" />
            <input name="domain" placeholder="www.acme.com (optional)" className="input py-1.5 text-[13px]" />
            <SubmitButton pendingText="Creating…" className="btn btn-primary btn-sm">
              Create site
            </SubmitButton>
          </form>
        )}
      </div>

      {sites.length === 0 && !canCreate && (
        <p className="rounded-xl border border-dashed border-[#e4e4e7] p-12 text-center text-[13px] text-[#a1a1aa]">
          No sites in this workspace yet.
        </p>
      )}

      {/* Recent posts */}
      {recentPosts.length > 0 && (
        <div className="overflow-hidden rounded-[10px] border border-[#e4e4e7] bg-white">
          <div className="flex items-center justify-between border-b border-[#ececec] px-[18px] py-3">
            <span className="text-[13.5px] font-bold text-[#18181b]">Recent posts</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-[#f2f2f0]">
                  <th className="ledger-label px-[18px] py-2 font-semibold">Title</th>
                  <th className="ledger-label px-[18px] py-2 font-semibold">Site</th>
                  <th className="ledger-label px-[18px] py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPosts.map((p) => {
                  const live = p.status === "published";
                  return (
                    <tr key={p.id} className="border-b border-[#f2f2f0] last:border-0">
                      <td className="px-[18px] py-3">
                        <Link
                          href={`/dashboard/sites/${p.siteId}/posts/${p.id}`}
                          className="text-[13.5px] font-semibold text-[#18181b] hover:text-brand"
                        >
                          {p.title}
                        </Link>
                      </td>
                      <td className="px-[18px] py-3">
                        <span className="flex items-center gap-2 text-[12.5px] text-[#52525b]">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ background: p.site.themeColor }}
                          />
                          {p.site.name}
                        </span>
                      </td>
                      <td className="px-[18px] py-3 text-right">
                        <span
                          className={`num rounded-full px-2 py-[3px] text-[10px] font-bold ${
                            live ? "bg-[#ecfdf3] text-[#167a45]" : "bg-[#fef3c7] text-[#b45309]"
                          }`}
                        >
                          {live ? "LIVE" : "DRAFT"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Plan strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[10px] border border-[#ececec] bg-[#fafaf9] px-[18px] py-3.5">
        {account.isPlatformAdmin ? (
          <>
            <span className="text-[12.5px] font-bold text-[#18181b]">Platform admin</span>
            <span className="flex-1 text-[12px] text-[#71717a]">Unlimited access to every feature.</span>
          </>
        ) : (
          <>
            <span className="text-[12.5px] font-bold text-[#18181b]">{PLANS[account.plan].name} plan</span>
            <UsageBar label="Sites" used={sites.length} limit={limits.sites} />
            <UsageBar label="Team" used={teamUsed} limit={limits.teamMembers} />
            {!account.isMember && (
              <Link href="/pricing" className="text-[12px] font-semibold text-[#167a45] hover:text-[#0e5c33]">
                Upgrade →
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}
