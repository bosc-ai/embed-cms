import { NextResponse } from "next/server";
import { getAccount, accountCan } from "@/lib/account";
import { getOwnedSite, listConnections } from "@/lib/integrations/store";
import {
  getDailySeries,
  getTopPages,
  getTopQueries,
  getBlogPerformance,
} from "@/lib/integrations/metrics";
import type { InsightsBundle } from "@/lib/integrations/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/sites/:siteId/insights — the whole 90-day bundle in one call. The
// client fetches this once and filters by date locally, so tab and range
// changes are instant.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const account = await getAccount();
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!accountCan(account, "view_insights")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { siteId } = await params;
  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const canManage = accountCan(account, "manage_analytics");
  const hasInsights =
    account.isPlatformAdmin || account.plan === "pro" || account.plan === "scale";

  if (!hasInsights) {
    const gated: InsightsBundle = {
      gated: true,
      canManage,
      siteName: site.name,
      lastSynced: null,
      connections: [],
      ga: null,
      gsc: null,
      blog: [],
    };
    return NextResponse.json(gated);
  }

  const connections = await listConnections(siteId);
  const byProvider = new Map(connections.map((c) => [c.provider, c]));
  const gaOn = !!byProvider.get("google_analytics")?.externalAccountId;
  const gscOn = !!byProvider.get("google_search_console")?.externalAccountId;

  const [ga, gsc, blog] = await Promise.all([
    gaOn
      ? Promise.all([
          getDailySeries(siteId, "google_analytics", "sessions"),
          getDailySeries(siteId, "google_analytics", "users"),
          getDailySeries(siteId, "google_analytics", "pageviews"),
          getTopPages(siteId, 12),
        ]).then(([sessions, users, pageviews, topPages]) => ({
          sessions,
          users,
          pageviews,
          topPages,
        }))
      : Promise.resolve(null),
    gscOn
      ? Promise.all([
          getDailySeries(siteId, "google_search_console", "clicks"),
          getDailySeries(siteId, "google_search_console", "impressions"),
          getDailySeries(siteId, "google_search_console", "position"),
          getTopQueries(siteId, 15),
        ]).then(([clicks, impressions, position, topQueries]) => ({
          clicks,
          impressions,
          position,
          topQueries,
        }))
      : Promise.resolve(null),
    getBlogPerformance(siteId, {
      blogBaseUrl: site.blogBaseUrl,
      customDomain: site.customDomain,
    }).then((r) => r.rows),
  ]);

  const lastSynced =
    connections.map((c) => c.lastSyncedAt).filter((v): v is string => !!v).sort().pop() ?? null;

  const bundle: InsightsBundle = {
    gated: false,
    canManage,
    siteName: site.name,
    lastSynced,
    connections,
    ga,
    gsc,
    blog,
  };
  return NextResponse.json(bundle);
}
