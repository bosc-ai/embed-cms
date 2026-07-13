import {
  getDailySeries,
  getTopPages,
  getTopQueries,
  sumSeries,
  avgSeries,
  type SeriesPoint,
  type TopPage,
  type TopQuery,
} from "@/lib/integrations/metrics";
import { syncSiteAction } from "@/lib/integrations/actions";
import MiniAreaChart from "./MiniAreaChart";

function fmt(v: number): string {
  return Math.round(v).toLocaleString("en-US");
}

function StatTile({
  label,
  value,
  points,
  color,
}: {
  label: string;
  value: string;
  points: number[];
  color: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{label}</p>
      <p className="mt-0.5 text-2xl font-bold tabular-nums text-zinc-900">{value}</p>
      <div className="mt-2">
        <MiniAreaChart points={points} color={color} />
      </div>
    </div>
  );
}

function TopTable({
  head,
  rows,
}: {
  head: string[];
  rows: string[][];
}) {
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-100">
            {head.map((h, i) => (
              <th
                key={h}
                className={`px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 ${
                  i === 0 ? "text-left" : "text-right"
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-b border-zinc-50 last:border-0">
              {r.map((c, ci) => (
                <td
                  key={ci}
                  className={`px-4 py-2 ${
                    ci === 0
                      ? "max-w-0 truncate text-left text-zinc-700"
                      : "whitespace-nowrap text-right tabular-nums text-zinc-600"
                  }`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-zinc-200 bg-white/60 p-6 text-center text-sm text-zinc-500">
      No data yet — hit “Sync now” to pull the last 28 days.
    </div>
  );
}

export default async function InsightsData({
  siteId,
  gaConfigured,
  gscConfigured,
  canManage,
  lastSyncedAt,
}: {
  siteId: string;
  gaConfigured: boolean;
  gscConfigured: boolean;
  canManage: boolean;
  lastSyncedAt: string | null;
}) {
  let gaSessions: SeriesPoint[] = [];
  let gaUsers: SeriesPoint[] = [];
  let gaViews: SeriesPoint[] = [];
  let topPages: TopPage[] = [];
  if (gaConfigured) {
    [gaSessions, gaUsers, gaViews, topPages] = await Promise.all([
      getDailySeries(siteId, "google_analytics", "sessions"),
      getDailySeries(siteId, "google_analytics", "users"),
      getDailySeries(siteId, "google_analytics", "pageviews"),
      getTopPages(siteId),
    ]);
  }

  let gscClicks: SeriesPoint[] = [];
  let gscImpr: SeriesPoint[] = [];
  let gscPos: SeriesPoint[] = [];
  let topQueries: TopQuery[] = [];
  if (gscConfigured) {
    [gscClicks, gscImpr, gscPos, topQueries] = await Promise.all([
      getDailySeries(siteId, "google_search_console", "clicks"),
      getDailySeries(siteId, "google_search_console", "impressions"),
      getDailySeries(siteId, "google_search_console", "position"),
      getTopQueries(siteId),
    ]);
  }

  const synced = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900">Overview</h2>
          <p className="text-xs text-zinc-400">
            Last 28 days{synced ? ` · last synced ${synced}` : " · not synced yet"}
          </p>
        </div>
        {canManage && (
          <form action={syncSiteAction}>
            <input type="hidden" name="siteId" value={siteId} />
            <button
              type="submit"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              Sync now
            </button>
          </form>
        )}
      </div>

      {gaConfigured && (
        <div className="mb-8">
          <h3 className="mb-2 text-sm font-semibold text-zinc-700">Traffic · Google Analytics</h3>
          {gaSessions.length > 0 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <StatTile label="Sessions" value={fmt(sumSeries(gaSessions))} points={gaSessions.map((p) => p.value)} color="#0b6e5c" />
                <StatTile label="Users" value={fmt(sumSeries(gaUsers))} points={gaUsers.map((p) => p.value)} color="#2563eb" />
                <StatTile label="Pageviews" value={fmt(sumSeries(gaViews))} points={gaViews.map((p) => p.value)} color="#7c3aed" />
              </div>
              {topPages.length > 0 && (
                <TopTable
                  head={["Top pages", "Views"]}
                  rows={topPages.map((p) => [p.page || "/", fmt(p.views)])}
                />
              )}
            </>
          ) : (
            <EmptyState />
          )}
        </div>
      )}

      {gscConfigured && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-zinc-700">Search · Google Search Console</h3>
          {gscClicks.length > 0 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <StatTile label="Clicks" value={fmt(sumSeries(gscClicks))} points={gscClicks.map((p) => p.value)} color="#0b6e5c" />
                <StatTile label="Impressions" value={fmt(sumSeries(gscImpr))} points={gscImpr.map((p) => p.value)} color="#2563eb" />
                <StatTile label="Avg position" value={avgSeries(gscPos).toFixed(1)} points={gscPos.map((p) => p.value)} color="#b45309" />
              </div>
              {topQueries.length > 0 && (
                <TopTable
                  head={["Top queries", "Clicks", "Impr.", "Pos."]}
                  rows={topQueries.map((q) => [
                    q.query,
                    fmt(q.clicks),
                    fmt(q.impressions),
                    q.position.toFixed(1),
                  ])}
                />
              )}
            </>
          ) : (
            <EmptyState />
          )}
        </div>
      )}
    </section>
  );
}
