import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapability, accountCan } from "@/lib/account";
import { prisma } from "@/lib/db";
import { getOwnedSite, listConnections } from "@/lib/integrations/store";
import { PROVIDERS } from "@/lib/integrations/providers";
import { RANGES, isRange, type RangeDays } from "@/lib/integrations/metrics";
import { syncSiteAction } from "@/lib/integrations/actions";
import {
  Overview,
  TrafficView,
  SearchView,
  ConnectionsView,
} from "@/components/insights/InsightsData";
import BlogPerformance from "@/components/insights/BlogPerformance";
import SiteSwitcher from "@/components/insights/SiteSwitcher";

export const dynamic = "force-dynamic";

const CONNECT_MESSAGES: Record<string, string> = {
  forbidden: "You don't have permission to connect data sources.",
  not_configured: "That source isn't configured yet. Add its API credentials in the environment.",
  connect_failed: "We couldn't finish connecting. Please try again.",
  cancelled: "Connection cancelled.",
  access_denied: "Access was denied on the provider's consent screen.",
};

function fmtSynced(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function BackLink({ siteId, name }: { siteId: string; name: string }) {
  return (
    <Link
      href={`/dashboard/sites/${siteId}`}
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <polyline points="15 18 9 12 15 6" />
      </svg>
      {name}
    </Link>
  );
}

function RangeControl({ siteId, view, range }: { siteId: string; view: string; range: RangeDays }) {
  return (
    <div className="flex items-center rounded-lg border border-border bg-white p-0.5">
      {RANGES.map((r) => {
        const active = r === range;
        return (
          <Link
            key={r}
            href={`/dashboard/sites/${siteId}/insights?view=${view}&range=${r}`}
            className={`num rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              active ? "bg-[var(--brand-tint)] text-[var(--brand-ink)]" : "text-muted hover:text-foreground"
            }`}
          >
            {r}d
          </Link>
        );
      })}
    </div>
  );
}

export default async function InsightsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ view?: string; range?: string; connected?: string; error?: string }>;
}) {
  const account = await requireCapability("view_insights");
  const { siteId } = await params;
  const sp = await searchParams;

  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) notFound();

  const hasInsights =
    account.isPlatformAdmin || account.plan === "pro" || account.plan === "scale";

  if (!hasInsights) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
          <BackLink siteId={siteId} name={site.name} />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Insights</h1>
          <div className="card card-pad mt-6 text-center">
            <h2 className="text-lg font-semibold text-foreground">Insights is a Pro feature</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Upgrade to Pro or Scale to connect Google Analytics and Search Console, and track
              every published post’s rankings and traffic.
            </p>
            <Link href="/dashboard" className="btn btn-primary mt-5">View plans</Link>
          </div>
        </div>
      </div>
    );
  }

  const canManage = accountCan(account, "manage_analytics");

  const [sites, connections] = await Promise.all([
    prisma.site.findMany({
      where: { userId: account.ownerId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    listConnections(siteId),
  ]);

  const byProvider = new Map(connections.map((c) => [c.provider, c]));
  const gaConfigured = !!byProvider.get("google_analytics")?.externalAccountId;
  const gscConfigured = !!byProvider.get("google_search_console")?.externalAccountId;
  const anyConfigured = gaConfigured || gscConfigured;
  const lastSynced =
    connections.map((c) => c.lastSyncedAt).filter((v): v is string => !!v).sort().pop() ?? null;

  const rangeNum = Number(sp.range);
  const range: RangeDays = isRange(rangeNum) ? rangeNum : 28;

  const tabs = [
    ...(anyConfigured ? [{ id: "overview", label: "Overview" }] : []),
    ...(gaConfigured ? [{ id: "traffic", label: "Traffic" }] : []),
    ...(gscConfigured ? [{ id: "search", label: "Search" }] : []),
    ...(anyConfigured ? [{ id: "blog", label: "Blog" }] : []),
    { id: "connections", label: "Connections" },
  ];
  const view = tabs.some((t) => t.id === sp.view)
    ? (sp.view as string)
    : anyConfigured
      ? "overview"
      : "connections";
  const analyticsTab = view === "overview" || view === "traffic" || view === "search";

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <BackLink siteId={siteId} name={site.name} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Insights</h1>
            <SiteSwitcher sites={sites} currentId={siteId} currentName={site.name} />
          </div>
          <div className="flex items-center gap-2">
            {analyticsTab && <RangeControl siteId={siteId} view={view} range={range} />}
            {canManage && (
              <form action={syncSiteAction}>
                <input type="hidden" name="siteId" value={siteId} />
                <button type="submit" className="btn btn-secondary btn-sm">Sync now</button>
              </form>
            )}
          </div>
        </div>
        <p className="num mt-1 text-xs text-muted">
          {lastSynced ? `Last synced ${fmtSynced(lastSynced)}` : "Not synced yet"}
        </p>

        {sp.connected && (
          <div className="mt-4 rounded-xl border border-[#c9e9d4] bg-[var(--brand-tint)] px-4 py-3 text-sm font-medium text-[var(--brand-ink)]">
            Connected {PROVIDERS[sp.connected as keyof typeof PROVIDERS]?.label ?? "source"}. Choose
            which account to track under Connections.
          </div>
        )}
        {sp.error && (
          <div
            className="mt-4 rounded-xl border px-4 py-3 text-sm font-medium"
            style={{ background: "#fffbeb", borderColor: "#fde68a", color: "#92400e" }}
          >
            {CONNECT_MESSAGES[sp.error] ?? "Something went wrong connecting that source."}
          </div>
        )}

        <nav className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
          {tabs.map((t) => {
            const active = t.id === view;
            return (
              <Link
                key={t.id}
                href={`/dashboard/sites/${siteId}/insights?view=${t.id}&range=${range}`}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border-[var(--brand)] text-foreground"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6">
          {view === "overview" && (
            <Overview siteId={siteId} range={range} gaConfigured={gaConfigured} gscConfigured={gscConfigured} />
          )}
          {view === "traffic" && <TrafficView siteId={siteId} range={range} />}
          {view === "search" && <SearchView siteId={siteId} range={range} />}
          {view === "blog" && <BlogPerformance siteId={siteId} site={site} />}
          {view === "connections" && <ConnectionsView siteId={siteId} canManage={canManage} />}
        </div>
      </div>
    </div>
  );
}
