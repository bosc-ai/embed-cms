import "server-only";
import { prisma } from "@/lib/db";
import { decryptToken, encryptToken } from "@/lib/crypto";
import { OAUTH_ENDPOINTS, type ProviderId } from "./providers";
import { getIntegrationRow } from "./store";

// Google API client helpers: keep a valid access token (refreshing + persisting
// when it has expired), and list the accounts/properties a connected user can
// map to a Site.

async function refreshGoogleToken(refreshToken: string) {
  const id = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const sec = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (!id || !sec) throw new Error("Google OAuth client not configured");
  const res = await fetch(OAUTH_ENDPOINTS.google.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: id,
      client_secret: sec,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Google token refresh failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  return {
    accessToken: data.access_token,
    expiresAt: data.expires_in
      ? new Date(Date.now() + data.expires_in * 1000)
      : null,
  };
}

/** A valid access token for an Integration row, refreshed + persisted if stale. */
export async function getGoogleAccessToken(integrationId: string): Promise<string> {
  const integ = await prisma.integration.findUnique({ where: { id: integrationId } });
  if (!integ?.accessToken) throw new Error("Integration not connected");

  const stillFresh =
    integ.expiresAt && integ.expiresAt.getTime() > Date.now() + 60_000;
  if (stillFresh) return decryptToken(integ.accessToken);

  if (!integ.refreshToken) return decryptToken(integ.accessToken); // best effort
  const refreshed = await refreshGoogleToken(decryptToken(integ.refreshToken));
  await prisma.integration.update({
    where: { id: integ.id },
    data: {
      accessToken: encryptToken(refreshed.accessToken),
      expiresAt: refreshed.expiresAt,
      status: "connected",
      lastError: null,
    },
  });
  return refreshed.accessToken;
}

async function googleGet<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Google API ${res.status}`);
  return (await res.json()) as T;
}

export type ExternalAccount = { id: string; name: string };

/** GA4 properties visible to the connected user (Admin API accountSummaries). */
export async function listGa4Properties(token: string): Promise<ExternalAccount[]> {
  type Resp = {
    accountSummaries?: {
      displayName?: string;
      propertySummaries?: { property?: string; displayName?: string }[];
    }[];
  };
  const data = await googleGet<Resp>(
    "https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200",
    token,
  );
  const out: ExternalAccount[] = [];
  for (const acc of data.accountSummaries ?? []) {
    for (const p of acc.propertySummaries ?? []) {
      if (!p.property) continue;
      out.push({
        id: p.property.replace(/^properties\//, ""), // "properties/123" -> "123"
        name:
          [p.displayName, acc.displayName].filter(Boolean).join(" · ") ||
          p.property,
      });
    }
  }
  return out;
}

/** Verified Search Console sites for the connected user. */
export async function listSearchConsoleSites(token: string): Promise<ExternalAccount[]> {
  type Resp = { siteEntry?: { siteUrl?: string; permissionLevel?: string }[] };
  const data = await googleGet<Resp>(
    "https://www.googleapis.com/webmasters/v3/sites",
    token,
  );
  return (data.siteEntry ?? [])
    .filter((s) => s.siteUrl && s.permissionLevel !== "siteUnverifiedUser")
    .map((s) => ({ id: s.siteUrl as string, name: s.siteUrl as string }));
}

export async function listAccountsForProvider(
  provider: ProviderId,
  token: string,
): Promise<ExternalAccount[]> {
  if (provider === "google_analytics") return listGa4Properties(token);
  if (provider === "google_search_console") return listSearchConsoleSites(token);
  return [];
}

/** Load selectable accounts for a site's connection, tolerant of errors. */
export async function loadAccountOptions(
  siteId: string,
  provider: ProviderId,
): Promise<{ options: ExternalAccount[]; error: string | null }> {
  try {
    const row = await getIntegrationRow(siteId, provider);
    if (!row) return { options: [], error: "not_connected" };
    const token = await getGoogleAccessToken(row.id);
    return { options: await listAccountsForProvider(provider, token), error: null };
  } catch (e) {
    return { options: [], error: e instanceof Error ? e.message : "load_failed" };
  }
}

/* --------------------------- Reporting pulls ------------------------------ */

async function googlePost<T>(url: string, token: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Google API ${res.status}`);
  return (await res.json()) as T;
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

// One day of metrics. `date` is YYYY-MM-DD.
export type DailyPoint = { date: string; values: Record<string, number> };
// A ranked breakdown row (top page / top query). `extra` carries secondary
// numbers (impressions, position) we fold into the stored dimensions JSON.
export type BreakdownRow = { key: string; value: number; extra?: Record<string, number> };

type ReportRows = {
  rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[];
};

/** GA4 daily sessions / users / pageviews for the last 28 days. */
export async function fetchGa4Daily(propertyId: string, token: string): Promise<DailyPoint[]> {
  const data = await googlePost<ReportRows>(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    token,
    {
      dateRanges: [{ startDate: "27daysAgo", endDate: "yesterday" }],
      dimensions: [{ name: "date" }],
      metrics: [{ name: "sessions" }, { name: "totalUsers" }, { name: "screenPageViews" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
    },
  );
  return (data.rows ?? []).map((r) => {
    const d = r.dimensionValues?.[0]?.value ?? ""; // YYYYMMDD
    return {
      date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`,
      values: {
        sessions: Number(r.metricValues?.[0]?.value ?? 0),
        users: Number(r.metricValues?.[1]?.value ?? 0),
        pageviews: Number(r.metricValues?.[2]?.value ?? 0),
      },
    };
  });
}

/** GA4 pages by views (last 28 days). Enough rows to match every post. */
export async function fetchGa4Pages(
  propertyId: string,
  token: string,
  limit = 200,
): Promise<BreakdownRow[]> {
  const data = await googlePost<ReportRows>(
    `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
    token,
    {
      dateRanges: [{ startDate: "27daysAgo", endDate: "yesterday" }],
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }],
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit,
    },
  );
  return (data.rows ?? []).map((r) => ({
    key: r.dimensionValues?.[0]?.value ?? "",
    value: Number(r.metricValues?.[0]?.value ?? 0),
  }));
}

type GscRows = {
  rows?: { keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }[];
};

/** Search Console daily clicks / impressions / avg position (3-day lag). */
export async function fetchGscDaily(siteUrl: string, token: string): Promise<DailyPoint[]> {
  const data = await googlePost<GscRows>(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    token,
    { startDate: ymd(daysAgo(30)), endDate: ymd(daysAgo(3)), dimensions: ["date"], rowLimit: 1000 },
  );
  return (data.rows ?? []).map((r) => ({
    date: r.keys?.[0] ?? "", // already YYYY-MM-DD
    values: {
      clicks: r.clicks ?? 0,
      impressions: r.impressions ?? 0,
      position: r.position ?? 0,
    },
  }));
}

/** Search Console top queries by clicks (site-wide). */
export async function fetchGscQueries(siteUrl: string, token: string): Promise<BreakdownRow[]> {
  const data = await googlePost<GscRows>(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    token,
    { startDate: ymd(daysAgo(30)), endDate: ymd(daysAgo(3)), dimensions: ["query"], rowLimit: 25 },
  );
  return (data.rows ?? []).map((r) => ({
    key: r.keys?.[0] ?? "",
    value: r.clicks ?? 0,
    extra: { impressions: r.impressions ?? 0, position: r.position ?? 0 },
  }));
}

/** Search Console per-page totals — for matching each post to its rankings. */
export async function fetchGscPages(siteUrl: string, token: string): Promise<BreakdownRow[]> {
  const data = await googlePost<GscRows>(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    token,
    { startDate: ymd(daysAgo(30)), endDate: ymd(daysAgo(3)), dimensions: ["page"], rowLimit: 500 },
  );
  return (data.rows ?? []).map((r) => ({
    key: r.keys?.[0] ?? "",
    value: r.clicks ?? 0,
    extra: { impressions: r.impressions ?? 0, position: r.position ?? 0 },
  }));
}

export type PageQueryRow = {
  page: string;
  query: string;
  clicks: number;
  impressions: number;
  position: number;
};

/** Search Console query-per-page — the keywords each individual post ranks for. */
export async function fetchGscPageQueries(
  siteUrl: string,
  token: string,
): Promise<PageQueryRow[]> {
  const data = await googlePost<GscRows>(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    token,
    {
      startDate: ymd(daysAgo(30)),
      endDate: ymd(daysAgo(3)),
      dimensions: ["page", "query"],
      rowLimit: 500,
    },
  );
  return (data.rows ?? []).map((r) => ({
    page: r.keys?.[0] ?? "",
    query: r.keys?.[1] ?? "",
    clicks: r.clicks ?? 0,
    impressions: r.impressions ?? 0,
    position: r.position ?? 0,
  }));
}
