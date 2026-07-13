import "server-only";
import { prisma } from "@/lib/db";

// Read helpers for the Insights dashboard. Everything comes from our own
// MetricDaily table (populated by the sync), so these are fast and never touch
// the live Google APIs.

export type SeriesPoint = { date: string; value: number };
export type TopPage = { page: string; views: number };
export type TopQuery = { query: string; clicks: number; impressions: number; position: number };

/** Daily time series for one overall metric (dimensions = "{}"), oldest first. */
export async function getDailySeries(
  siteId: string,
  provider: string,
  metric: string,
): Promise<SeriesPoint[]> {
  const rows = await prisma.metricDaily.findMany({
    where: { siteId, provider, metric, dimensions: "{}" },
    orderBy: { date: "asc" },
  });
  return rows.map((r) => ({ date: r.date.toISOString().slice(0, 10), value: r.value }));
}

export async function getTopPages(siteId: string, limit = 8): Promise<TopPage[]> {
  const rows = await prisma.metricDaily.findMany({
    where: {
      siteId,
      provider: "google_analytics",
      metric: "pageviews",
      NOT: { dimensions: "{}" },
    },
    orderBy: { value: "desc" },
    take: limit,
  });
  return rows.map((r) => {
    const d = JSON.parse(r.dimensions) as { page?: string };
    return { page: d.page ?? "", views: r.value };
  });
}

export async function getTopQueries(siteId: string, limit = 10): Promise<TopQuery[]> {
  const rows = await prisma.metricDaily.findMany({
    where: {
      siteId,
      provider: "google_search_console",
      metric: "clicks",
      NOT: { dimensions: "{}" },
    },
    orderBy: { value: "desc" },
    take: limit,
  });
  return rows.map((r) => {
    const d = JSON.parse(r.dimensions) as {
      query?: string;
      impressions?: string;
      position?: string;
    };
    return {
      query: d.query ?? "",
      clicks: r.value,
      impressions: Number(d.impressions ?? 0),
      position: Number(d.position ?? 0),
    };
  });
}

export function sumSeries(points: SeriesPoint[]): number {
  return points.reduce((a, p) => a + p.value, 0);
}

export function avgSeries(points: SeriesPoint[]): number {
  return points.length ? sumSeries(points) / points.length : 0;
}

// The valid date-range windows the dashboard offers (days).
export const RANGES = [7, 28, 90] as const;
export type RangeDays = (typeof RANGES)[number];

export function isRange(v: number): v is RangeDays {
  return (RANGES as readonly number[]).includes(v);
}

/** Last `days` points of a series (already oldest-first). */
export function sliceLast(points: SeriesPoint[], days: number): SeriesPoint[] {
  return days > 0 && points.length > days ? points.slice(points.length - days) : points;
}

/** Split into the current window and the immediately prior one (for deltas). */
export function splitPeriods(
  points: SeriesPoint[],
  days: number,
): { cur: SeriesPoint[]; prev: SeriesPoint[] | null } {
  const cur = sliceLast(points, days);
  if (points.length < days * 2) return { cur, prev: null };
  const prev = points.slice(points.length - days * 2, points.length - days);
  return { cur, prev };
}

export function pctChange(cur: number, prev: number): number | null {
  if (!Number.isFinite(prev) || prev === 0) return null;
  return ((cur - prev) / prev) * 100;
}

/* ----------------------------- Blog performance --------------------------- */
// Join each published Post to its own Search Console rankings + Analytics
// traffic. We already know every post's URL (we publish it), which is what makes
// this attribution possible.

type SiteUrlParts = {
  blogBaseUrl: string | null;
  customDomain: string | null;
};

export type BlogStatus = "ranking" | "indexed" | "none";

export type BlogRow = {
  postId: string;
  title: string;
  url: string | null;
  views: number;
  clicks: number;
  impressions: number;
  position: number | null;
  topQuery: { query: string; position: number } | null;
  status: BlogStatus;
};

// The public base URL where this site's posts actually live — the only thing a
// client's own GA4/GSC will report on. The hosted fallback won't appear there.
function siteBase(site: SiteUrlParts): string | null {
  if (site.blogBaseUrl) return site.blogBaseUrl.replace(/\/+$/, "");
  if (site.customDomain) return `https://${site.customDomain}`;
  return null;
}

function norm(u: string): string {
  return u.replace(/\/+$/, "");
}

function pathOf(u: string): string | null {
  try {
    return new URL(u).pathname;
  } catch {
    return null;
  }
}

export async function getBlogPerformance(
  siteId: string,
  site: SiteUrlParts,
): Promise<{ base: string | null; rows: BlogRow[] }> {
  const base = siteBase(site);

  const [posts, gaPageRows, gscPageRows, pqRows] = await Promise.all([
    prisma.post.findMany({
      where: { siteId, status: "published" },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, slug: true },
    }),
    prisma.metricDaily.findMany({
      where: { siteId, provider: "google_analytics", metric: "pageviews", NOT: { dimensions: "{}" } },
    }),
    prisma.metricDaily.findMany({
      where: { siteId, provider: "google_search_console", metric: "gsc_page" },
    }),
    prisma.metricDaily.findMany({
      where: { siteId, provider: "google_search_console", metric: "gsc_page_query" },
      orderBy: { value: "desc" },
    }),
  ]);

  // GA4 pageviews keyed by (normalized) path.
  const viewsByPath = new Map<string, number>();
  for (const r of gaPageRows) {
    const d = JSON.parse(r.dimensions) as { page?: string };
    if (d.page) viewsByPath.set(norm(d.page), r.value);
  }

  // GSC totals keyed by (normalized) full URL.
  const gscByUrl = new Map<string, { clicks: number; impressions: number; position: number }>();
  for (const r of gscPageRows) {
    const d = JSON.parse(r.dimensions) as { page?: string; impressions?: string; position?: string };
    if (d.page) {
      gscByUrl.set(norm(d.page), {
        clicks: r.value,
        impressions: Number(d.impressions ?? 0),
        position: Number(d.position ?? 0),
      });
    }
  }

  // Best query per URL (rows are already ordered by clicks desc).
  const topQueryByUrl = new Map<string, { query: string; position: number }>();
  for (const r of pqRows) {
    const d = JSON.parse(r.dimensions) as { page?: string; query?: string; position?: string };
    if (d.page && !topQueryByUrl.has(norm(d.page))) {
      topQueryByUrl.set(norm(d.page), {
        query: d.query ?? "",
        position: Number(d.position ?? 0),
      });
    }
  }

  const rows: BlogRow[] = posts.map((p) => {
    const url = base ? `${base}/${p.slug}` : null;
    const path = url ? pathOf(url) : null;
    const views = path ? viewsByPath.get(norm(path)) ?? 0 : 0;
    const gsc = url ? gscByUrl.get(norm(url)) : undefined;
    const topQuery = url ? topQueryByUrl.get(norm(url)) ?? null : null;

    const impressions = gsc?.impressions ?? 0;
    const position = gsc ? gsc.position : null;
    let status: BlogStatus = "none";
    if (impressions > 0) {
      status = position !== null && position > 0 && position <= 20 ? "ranking" : "indexed";
    }

    return {
      postId: p.id,
      title: p.title,
      url,
      views,
      clicks: gsc?.clicks ?? 0,
      impressions,
      position,
      topQuery,
      status,
    };
  });

  return { base, rows };
}
