import type { ReactNode } from "react";
import {
  getDailySeries,
  getTopPages,
  getTopQueries,
  sumSeries,
  avgSeries,
  splitPeriods,
  pctChange,
  type SeriesPoint,
  type RangeDays,
} from "@/lib/integrations/metrics";
import { listConnections } from "@/lib/integrations/store";
import {
  PROVIDERS,
  providersForPhase,
  type ProviderDef,
} from "@/lib/integrations/providers";
import { loadAccountOptions, type ExternalAccount } from "@/lib/integrations/google";
import {
  disconnectIntegrationAction,
  setIntegrationAccountAction,
} from "@/lib/integrations/actions";
import MiniAreaChart from "./MiniAreaChart";

function fmt(v: number): string {
  return Math.round(v).toLocaleString("en-US");
}
function fmtDate(d: string): string {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/* ------------------------------ Primitives -------------------------------- */

function DeltaBadge({ pct, good }: { pct: number; good: boolean }) {
  const up = pct >= 0;
  return (
    <span
      className={`num inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
        good ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#fee2e2] text-[#b91c1c]"
      }`}
      title="vs. the previous period"
    >
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden>
        {up ? <polyline points="6 15 12 9 18 15" /> : <polyline points="6 9 12 15 18 9" />}
      </svg>
      {Math.abs(pct).toFixed(0)}%
    </span>
  );
}

function KpiTile({
  label,
  value,
  deltaPct,
  good,
  points,
}: {
  label: string;
  value: string;
  deltaPct: number | null;
  good: boolean;
  points: number[];
}) {
  return (
    <div className="card p-4">
      <p className="ledger-label">{label}</p>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="num text-[26px] font-semibold leading-none text-foreground">{value}</span>
        {deltaPct !== null && <DeltaBadge pct={deltaPct} good={good} />}
      </div>
      <div className="mt-4">
        <MiniAreaChart points={points} height={40} />
      </div>
    </div>
  );
}

function ChartCard({
  title,
  total,
  series,
}: {
  title: string;
  total: string;
  series: SeriesPoint[];
}) {
  return (
    <div className="card card-pad">
      <div className="flex items-baseline justify-between">
        <p className="ledger-label">{title}</p>
        <span className="num text-sm font-semibold text-foreground">{total}</span>
      </div>
      <div className="mt-4">
        <MiniAreaChart points={series.map((p) => p.value)} height={190} baseline />
      </div>
      {series.length > 0 && (
        <div className="num mt-2 flex justify-between text-[11px] text-[#a1a1aa]">
          <span>{fmtDate(series[0].date)}</span>
          <span>{fmtDate(series[series.length - 1].date)}</span>
        </div>
      )}
    </div>
  );
}

type Col = { label: string; numeric?: boolean };

function DataTable({
  columns,
  rows,
}: {
  columns: Col[];
  rows: ReactNode[][];
}) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {columns.map((c, i) => (
                <th
                  key={i}
                  className={`ledger-label px-4 py-2.5 ${c.numeric ? "text-right" : "text-left"} ${i === 0 ? "pl-5" : ""}`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} className="border-b border-[#f4f4f5] transition-colors last:border-0 hover:bg-[#fafafa]">
                {r.map((cell, ci) => (
                  <td
                    key={ci}
                    className={`px-4 py-2.5 ${
                      columns[ci].numeric ? "num text-right text-foreground" : "text-left text-[#3f3f46]"
                    } ${ci === 0 ? "max-w-0 truncate pl-5" : "whitespace-nowrap"}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="card grid place-items-center px-6 py-12 text-center">
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

/* ------------------------------- KPI compute ------------------------------ */

type Kpi = { label: string; value: string; deltaPct: number | null; good: boolean; points: number[] };

function kpi(
  label: string,
  series: SeriesPoint[],
  range: RangeDays,
  opts: { avg?: boolean; lowerIsBetter?: boolean } = {},
): Kpi {
  const { cur, prev } = splitPeriods(series, range);
  const aggregate = opts.avg ? avgSeries : sumSeries;
  const curVal = aggregate(cur);
  const value = opts.avg ? curVal.toFixed(1) : fmt(curVal);
  const deltaPct = prev ? pctChange(aggregate(cur), aggregate(prev)) : null;
  const good =
    deltaPct === null ? false : opts.lowerIsBetter ? deltaPct < 0 : deltaPct >= 0;
  return { label, value, deltaPct, good, points: cur.map((p) => p.value) };
}

function KpiGrid({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((k) => (
        <KpiTile key={k.label} {...k} />
      ))}
    </div>
  );
}

/* --------------------------------- Views ---------------------------------- */

export async function Overview({
  siteId,
  range,
  gaConfigured,
  gscConfigured,
}: {
  siteId: string;
  range: RangeDays;
  gaConfigured: boolean;
  gscConfigured: boolean;
}) {
  const ga = gaConfigured
    ? await Promise.all([
        getDailySeries(siteId, "google_analytics", "sessions"),
        getDailySeries(siteId, "google_analytics", "users"),
      ])
    : null;
  const gsc = gscConfigured
    ? await Promise.all([
        getDailySeries(siteId, "google_search_console", "clicks"),
        getDailySeries(siteId, "google_search_console", "position"),
      ])
    : null;

  const kpis: Kpi[] = [];
  if (ga) {
    kpis.push(kpi("Sessions", ga[0], range));
    kpis.push(kpi("Users", ga[1], range));
  }
  if (gsc) {
    kpis.push(kpi("Search clicks", gsc[0], range));
    kpis.push(kpi("Avg position", gsc[1], range, { avg: true, lowerIsBetter: true }));
  }

  const gaSessions = ga ? sliceForRange(ga[0], range) : null;
  const gscClicks = gsc ? sliceForRange(gsc[0], range) : null;
  const noData = kpis.length > 0 && kpis.every((k) => k.points.every((v) => v === 0));

  return (
    <div className="space-y-4">
      {kpis.length > 0 && <KpiGrid items={kpis} />}
      <div className="grid gap-4 lg:grid-cols-2">
        {gaSessions && <ChartCard title="Sessions" total={fmt(sumSeries(gaSessions))} series={gaSessions} />}
        {gscClicks && <ChartCard title="Search clicks" total={fmt(sumSeries(gscClicks))} series={gscClicks} />}
      </div>
      {noData && (
        <EmptyState label="No data in this range yet. Run a sync, or widen the date range." />
      )}
    </div>
  );
}

// small local helper (avoids importing sliceLast just for views)
function sliceForRange(series: SeriesPoint[], range: RangeDays): SeriesPoint[] {
  return series.length > range ? series.slice(series.length - range) : series;
}

export async function TrafficView({ siteId, range }: { siteId: string; range: RangeDays }) {
  const [sessions, users, pageviews, pages] = await Promise.all([
    getDailySeries(siteId, "google_analytics", "sessions"),
    getDailySeries(siteId, "google_analytics", "users"),
    getDailySeries(siteId, "google_analytics", "pageviews"),
    getTopPages(siteId, 12),
  ]);

  if (sessions.length === 0) {
    return <EmptyState label="No Analytics data yet. Run a sync to pull traffic." />;
  }

  const cur = sliceForRange(sessions, range);
  return (
    <div className="space-y-4">
      <KpiGrid
        items={[
          kpi("Sessions", sessions, range),
          kpi("Users", users, range),
          kpi("Pageviews", pageviews, range),
        ]}
      />
      <ChartCard title="Sessions over time" total={fmt(sumSeries(cur))} series={cur} />
      {pages.length > 0 && (
        <div>
          <p className="ledger-label mb-2">Top pages · last 28 days</p>
          <DataTable
            columns={[{ label: "Page" }, { label: "Views", numeric: true }]}
            rows={pages.map((p) => [
              <span key="p" className="block truncate text-foreground" title={p.page || "/"}>{p.page || "/"}</span>,
              fmt(p.views),
            ])}
          />
        </div>
      )}
    </div>
  );
}

export async function SearchView({ siteId, range }: { siteId: string; range: RangeDays }) {
  const [clicks, impressions, position, queries] = await Promise.all([
    getDailySeries(siteId, "google_search_console", "clicks"),
    getDailySeries(siteId, "google_search_console", "impressions"),
    getDailySeries(siteId, "google_search_console", "position"),
    getTopQueries(siteId, 15),
  ]);

  if (clicks.length === 0) {
    return <EmptyState label="No Search Console data yet. Run a sync to pull rankings." />;
  }

  const cur = sliceForRange(clicks, range);
  return (
    <div className="space-y-4">
      <KpiGrid
        items={[
          kpi("Clicks", clicks, range),
          kpi("Impressions", impressions, range),
          kpi("Avg position", position, range, { avg: true, lowerIsBetter: true }),
        ]}
      />
      <ChartCard title="Clicks over time" total={fmt(sumSeries(cur))} series={cur} />
      {queries.length > 0 && (
        <div>
          <p className="ledger-label mb-2">Top keywords · last 28 days</p>
          <DataTable
            columns={[
              { label: "Query" },
              { label: "Clicks", numeric: true },
              { label: "Impr.", numeric: true },
              { label: "Pos.", numeric: true },
            ]}
            rows={queries.map((q) => [
              <span key="q" className="block truncate text-foreground" title={q.query}>{q.query}</span>,
              fmt(q.clicks),
              fmt(q.impressions),
              q.position.toFixed(1),
            ])}
          />
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Connections ------------------------------- */

export async function ConnectionsView({
  siteId,
  canManage,
}: {
  siteId: string;
  canManage: boolean;
}) {
  const connections = await listConnections(siteId);
  const byProvider = new Map(connections.map((c) => [c.provider, c]));
  const live = providersForPhase(1);
  const upcoming: ProviderDef[] = [
    PROVIDERS.google_ads,
    PROVIDERS.meta_ads,
    PROVIDERS.google_business,
  ];

  const optionEntries = await Promise.all(
    live
      .filter((p) => {
        const c = byProvider.get(p.id);
        return c && !c.externalAccountId;
      })
      .map(async (p) => [p.id, await loadAccountOptions(siteId, p.id)] as const),
  );
  const optionsMap = new Map(optionEntries);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {live.map((p) => (
          <ProviderCard
            key={p.id}
            provider={p}
            siteId={siteId}
            connection={byProvider.get(p.id)}
            canManage={canManage}
            accountOptions={optionsMap.get(p.id)}
          />
        ))}
      </div>

      <div>
        <p className="ledger-label mb-3">Coming in later phases</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {upcoming.map((p) => (
            <div key={p.id} className="card p-5 opacity-70">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">{p.label}</h3>
                <span className="badge badge-zinc">Phase {p.phase}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">{p.blurb}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProviderCard({
  provider,
  siteId,
  connection,
  canManage,
  accountOptions,
}: {
  provider: ProviderDef;
  siteId: string;
  connection?: Awaited<ReturnType<typeof listConnections>>[number];
  canManage: boolean;
  accountOptions?: { options: ExternalAccount[]; error: string | null };
}) {
  const connected = !!connection;
  const chosen = connection?.externalAccountId;
  const noun = provider.id === "google_analytics" ? "property" : "site";

  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{provider.label}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">{provider.blurb}</p>
        </div>
        {connected && <span className="badge badge-brand">Connected</span>}
      </div>

      {!connected ? (
        <div className="mt-4">
          {canManage ? (
            <a className="btn btn-primary btn-sm" href={`/api/integrations/start?provider=${provider.id}&siteId=${siteId}`}>
              Connect {provider.label}
            </a>
          ) : (
            <p className="text-xs text-muted">Ask an admin to connect this source.</p>
          )}
        </div>
      ) : (
        <div className="mt-4 border-t border-[#f4f4f5] pt-4">
          {connection?.externalUserEmail && (
            <p className="truncate text-xs text-muted">Granted by {connection.externalUserEmail}</p>
          )}

          {chosen ? (
            <p className="mt-1.5 text-xs text-[#3f3f46]">
              Tracking <span className="font-semibold text-foreground">{connection?.externalAccountName}</span>
            </p>
          ) : canManage ? (
            <div className="mt-2">
              {accountOptions && accountOptions.options.length > 0 ? (
                <form action={setIntegrationAccountAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="siteId" value={siteId} />
                  <input type="hidden" name="provider" value={provider.id} />
                  <label className="sr-only" htmlFor={`acct-${provider.id}`}>Choose a {noun}</label>
                  <select id={`acct-${provider.id}`} name="accountId" required defaultValue="" className="select !w-auto flex-1 !py-1.5 text-xs">
                    <option value="" disabled>Choose a {noun}…</option>
                    {accountOptions.options.map((o) => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                  <button type="submit" className="btn btn-primary btn-sm">Save</button>
                </form>
              ) : (
                <p className="text-xs font-medium text-[#b45309]">
                  {accountOptions?.error ? "Couldn’t load accounts. Try reconnecting." : `No ${noun} found for this login.`}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1.5 text-xs font-medium text-[#b45309]">Waiting for an admin to choose a {noun}.</p>
          )}

          {canManage && (
            <form action={disconnectIntegrationAction} className="mt-3">
              <input type="hidden" name="siteId" value={siteId} />
              <input type="hidden" name="provider" value={provider.id} />
              <button type="submit" className="text-xs font-semibold text-muted underline-offset-2 hover:text-[#b91c1c] hover:underline">
                Disconnect
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
