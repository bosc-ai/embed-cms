// Client-safe types + pure helpers for Insights. No server-only imports, so both
// the API routes (server) and the InsightsPanel (client) can import from here.

export type SeriesPoint = { date: string; value: number };
export type TopPage = { page: string; views: number };
export type TopQuery = { query: string; clicks: number; impressions: number; position: number };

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

export type ConnectionView = {
  provider: string;
  status: string;
  externalAccountId: string | null;
  externalAccountName: string | null;
  externalUserEmail: string | null;
  expiresAt: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
};

// Everything the dashboard needs for a site, fetched once (90 days) and then
// filtered by date entirely on the client.
export type InsightsBundle = {
  gated: boolean; // true when the plan doesn't include Insights
  canManage: boolean;
  siteName: string;
  lastSynced: string | null;
  connections: ConnectionView[];
  ga: {
    sessions: SeriesPoint[];
    users: SeriesPoint[];
    pageviews: SeriesPoint[];
    topPages: TopPage[];
  } | null;
  gsc: {
    clicks: SeriesPoint[];
    impressions: SeriesPoint[];
    position: SeriesPoint[];
    topQueries: TopQuery[];
  } | null;
  blog: BlogRow[];
};

export const RANGES = [7, 28, 90] as const;
export type RangeDays = (typeof RANGES)[number];
export function isRange(v: number): v is RangeDays {
  return (RANGES as readonly number[]).includes(v);
}

export function sumSeries(p: SeriesPoint[]): number {
  return p.reduce((a, x) => a + x.value, 0);
}
export function avgSeries(p: SeriesPoint[]): number {
  return p.length ? sumSeries(p) / p.length : 0;
}
export function sliceLast(p: SeriesPoint[], days: number): SeriesPoint[] {
  return days > 0 && p.length > days ? p.slice(p.length - days) : p;
}
export function pctChange(cur: number, prev: number): number | null {
  if (!Number.isFinite(prev) || prev === 0) return null;
  return ((cur - prev) / prev) * 100;
}

/** Points whose date falls in [from, to] (YYYY-MM-DD, lexicographic-safe). */
export function inRange(p: SeriesPoint[], from: string, to: string): SeriesPoint[] {
  return p.filter((x) => x.date >= from && x.date <= to);
}

export function addDays(d: string, n: number): string {
  const dt = new Date(`${d}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}
