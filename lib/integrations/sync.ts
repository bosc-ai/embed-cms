import "server-only";
import { prisma } from "@/lib/db";
import {
  getGoogleAccessToken,
  fetchGa4Daily,
  fetchGa4Pages,
  fetchGscDaily,
  fetchGscQueries,
  fetchGscPages,
  fetchGscPageQueries,
} from "./google";

// Pull the last ~28 days for every configured connection on a site and write
// normalized rows into MetricDaily. Each provider's window is replaced wholesale
// (delete-then-insert) so a re-sync is idempotent.
//
// Row shapes written (metric · dimensions):
//   overall daily        sessions|users|pageviews|clicks|impressions|position · {}
//   GA4 per page         pageviews        · {page}
//   GSC top queries      clicks           · {query,impressions,position}
//   GSC per page         gsc_page         · {page,impressions,position}
//   GSC per page+query   gsc_page_query   · {page,query,impressions,position}

type Row = { date: Date; metric: string; value: number; dimensions: string };

function toDate(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

async function writeRows(siteId: string, provider: string, rows: Row[]) {
  await prisma.$transaction([
    prisma.metricDaily.deleteMany({ where: { siteId, provider } }),
    prisma.metricDaily.createMany({
      data: rows.map((r) => ({ siteId, provider, ...r })),
    }),
  ]);
}

async function syncGa4(integrationId: string, siteId: string, propertyId: string) {
  const token = await getGoogleAccessToken(integrationId);
  const daily = await fetchGa4Daily(propertyId, token);
  const pages = await fetchGa4Pages(propertyId, token);

  const rows: Row[] = [];
  for (const d of daily) {
    const date = toDate(d.date);
    for (const [metric, value] of Object.entries(d.values)) {
      rows.push({ date, metric, value, dimensions: "{}" });
    }
  }
  const asOf = daily.length ? toDate(daily[daily.length - 1].date) : new Date();
  for (const p of pages) {
    rows.push({
      date: asOf,
      metric: "pageviews",
      value: p.value,
      dimensions: JSON.stringify({ page: p.key }),
    });
  }
  await writeRows(siteId, "google_analytics", rows);
}

async function syncGsc(integrationId: string, siteId: string, siteUrl: string) {
  const token = await getGoogleAccessToken(integrationId);
  const daily = await fetchGscDaily(siteUrl, token);
  const queries = await fetchGscQueries(siteUrl, token);
  const pages = await fetchGscPages(siteUrl, token);
  const pageQueries = await fetchGscPageQueries(siteUrl, token);

  const rows: Row[] = [];
  for (const d of daily) {
    const date = toDate(d.date);
    for (const [metric, value] of Object.entries(d.values)) {
      rows.push({ date, metric, value, dimensions: "{}" });
    }
  }
  const asOf = daily.length ? toDate(daily[daily.length - 1].date) : new Date();

  for (const q of queries) {
    rows.push({
      date: asOf,
      metric: "clicks",
      value: q.value,
      dimensions: JSON.stringify({
        query: q.key,
        impressions: String(q.extra?.impressions ?? 0),
        position: String(q.extra?.position ?? 0),
      }),
    });
  }
  for (const pg of pages) {
    rows.push({
      date: asOf,
      metric: "gsc_page",
      value: pg.value,
      dimensions: JSON.stringify({
        page: pg.key,
        impressions: String(pg.extra?.impressions ?? 0),
        position: String(pg.extra?.position ?? 0),
      }),
    });
  }
  for (const pq of pageQueries) {
    rows.push({
      date: asOf,
      metric: "gsc_page_query",
      value: pq.clicks,
      dimensions: JSON.stringify({
        page: pq.page,
        query: pq.query,
        impressions: String(pq.impressions),
        position: String(pq.position),
      }),
    });
  }
  await writeRows(siteId, "google_search_console", rows);
}

export type SyncResult = { provider: string; ok: boolean; error?: string };

export async function syncSite(siteId: string): Promise<SyncResult[]> {
  const integrations = await prisma.integration.findMany({
    where: { siteId, status: "connected", externalAccountId: { not: null } },
  });

  const results: SyncResult[] = [];
  for (const integ of integrations) {
    const account = integ.externalAccountId as string;
    try {
      if (integ.provider === "google_analytics") {
        await syncGa4(integ.id, siteId, account);
      } else if (integ.provider === "google_search_console") {
        await syncGsc(integ.id, siteId, account);
      } else {
        continue; // paid + business sources land in later phases
      }
      await prisma.integration.update({
        where: { id: integ.id },
        data: { lastSyncedAt: new Date(), lastError: null },
      });
      results.push({ provider: integ.provider, ok: true });
    } catch (e) {
      const error = e instanceof Error ? e.message : "sync_failed";
      await prisma.integration.update({
        where: { id: integ.id },
        data: { lastError: error },
      });
      results.push({ provider: integ.provider, ok: false, error });
    }
  }
  return results;
}
