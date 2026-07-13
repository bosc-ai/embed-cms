"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import MiniAreaChart from "./MiniAreaChart";
import {
  addDays,
  avgSeries,
  inRange,
  pctChange,
  sumSeries,
  RANGES,
  type InsightsBundle,
  type SeriesPoint,
} from "@/lib/integrations/shared";
import { PROVIDERS, providersForPhase, type ProviderDef } from "@/lib/integrations/providers";
import {
  disconnectIntegrationAction,
  setIntegrationAccountAction,
  syncSiteAction,
} from "@/lib/integrations/actions";

/* --------------------------------- utils ---------------------------------- */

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
function daysInWindow(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.max(1, Math.round(ms / 86_400_000) + 1);
}

type Kpi = { label: string; value: string; delta: number | null; good: boolean; points: number[] };

function computeKpi(
  label: string,
  series: SeriesPoint[],
  from: string,
  to: string,
  opts: { avg?: boolean; lowerIsBetter?: boolean } = {},
): Kpi {
  const cur = inRange(series, from, to);
  const len = daysInWindow(from, to);
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(len - 1));
  const prev = inRange(series, prevFrom, prevTo);
  const agg = opts.avg ? avgSeries : sumSeries;
  const curVal = agg(cur);
  const prevVal = prev.length ? agg(prev) : null;
  const delta = prevVal !== null ? pctChange(curVal, prevVal) : null;
  const good = delta === null ? false : opts.lowerIsBetter ? delta < 0 : delta >= 0;
  return {
    label,
    value: opts.avg ? curVal.toFixed(1) : fmt(curVal),
    delta,
    good,
    points: cur.map((p) => p.value),
  };
}

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/* ------------------------------ presentational ---------------------------- */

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

function KpiTile({ k }: { k: Kpi }) {
  return (
    <div className="card p-4">
      <p className="ledger-label">{k.label}</p>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="num text-[26px] font-semibold leading-none text-foreground">{k.value}</span>
        {k.delta !== null && <DeltaBadge pct={k.delta} good={k.good} />}
      </div>
      <div className="mt-4">
        <MiniAreaChart points={k.points} height={40} />
      </div>
    </div>
  );
}

function ChartCard({ title, total, series }: { title: string; total: string; series: SeriesPoint[] }) {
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

function Table({ columns, rows }: { columns: { label: string; numeric?: boolean }[]; rows: ReactNode[][] }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {columns.map((c, i) => (
                <th key={i} className={`ledger-label px-4 py-2.5 ${c.numeric ? "text-right" : "text-left"} ${i === 0 ? "pl-5" : ""}`}>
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
                    className={`px-4 py-2.5 ${columns[ci].numeric ? "num text-right text-foreground" : "text-left text-[#3f3f46]"} ${ci === 0 ? "max-w-0 truncate pl-5" : "whitespace-nowrap"}`}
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

function Empty({ label }: { label: string }) {
  return (
    <div className="card grid place-items-center px-6 py-12 text-center">
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#f1f1f1]" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl bg-[#f1f1f1]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#f1f1f1]" />
      </div>
    </div>
  );
}

/* --------------------------------- panel ---------------------------------- */

const STATUS: Record<string, { label: string; badge: string }> = {
  ranking: { label: "Ranking", badge: "badge-green" },
  indexed: { label: "Indexed", badge: "badge-amber" },
  none: { label: "No data", badge: "badge-zinc" },
};

type Mode = number | "custom";

export default function InsightsPanel({ siteId }: { siteId: string }) {
  const [bundle, setBundle] = useState<InsightsBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState("overview");
  const [mode, setMode] = useState<Mode>(28);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/sites/${siteId}/insights`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as InsightsBundle;
      setBundle(data);
      setError(null);
    } catch {
      setError("Couldn’t load insights. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [siteId]);

  useEffect(() => {
    // Mount fetch; the setState calls run after the await inside load(), not
    // synchronously in the effect body.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Latest day present in the data, used to anchor the preset ranges.
  const maxDate = useMemo(() => {
    if (!bundle) return "";
    const all: string[] = [];
    if (bundle.ga) all.push(...bundle.ga.sessions.map((p) => p.date));
    if (bundle.gsc) all.push(...bundle.gsc.clicks.map((p) => p.date));
    return all.length ? all.sort().pop()! : new Date().toISOString().slice(0, 10);
  }, [bundle]);

  // Seed the custom inputs once the data window is known. Adjusting state during
  // render (guarded) is React's recommended alternative to an effect here.
  if (maxDate && !customTo) {
    setCustomTo(maxDate);
    setCustomFrom(addDays(maxDate, -27));
  }

  const { from, to } = !maxDate
    ? { from: "", to: "" }
    : mode === "custom"
      ? { from: customFrom || maxDate, to: customTo || maxDate }
      : { from: addDays(maxDate, -(mode - 1)), to: maxDate };

  const configured = !!bundle && (!!bundle.ga || !!bundle.gsc);

  const tabs = useMemo(() => {
    if (!bundle) return [];
    const t: { id: string; label: string }[] = [];
    if (configured) t.push({ id: "overview", label: "Overview" });
    if (bundle.ga) t.push({ id: "traffic", label: "Traffic" });
    if (bundle.gsc) t.push({ id: "search", label: "Search" });
    if (configured) t.push({ id: "blog", label: "Blog" });
    t.push({ id: "connections", label: "Connections" });
    return t;
  }, [bundle, configured]);

  // Keep the active tab valid as data loads (adjust during render, guarded).
  if (tabs.length > 0 && !tabs.some((t) => t.id === tab)) {
    setTab(configured ? "overview" : "connections");
  }

  async function runAction(fn: (fd: FormData) => Promise<void>, fd: FormData) {
    setBusy(true);
    try {
      await fn(fd);
      await load();
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    if (!bundle) return;
    const map = (s: SeriesPoint[]) => new Map(s.map((p) => [p.date, p.value]));
    const dates = new Set<string>();
    const ga = bundle.ga;
    const gsc = bundle.gsc;
    const gaS = ga ? map(inRange(ga.sessions, from, to)) : null;
    const gaU = ga ? map(inRange(ga.users, from, to)) : null;
    const gaV = ga ? map(inRange(ga.pageviews, from, to)) : null;
    const gcC = gsc ? map(inRange(gsc.clicks, from, to)) : null;
    const gcI = gsc ? map(inRange(gsc.impressions, from, to)) : null;
    const gcP = gsc ? map(inRange(gsc.position, from, to)) : null;
    [gaS, gcC].forEach((m) => m && m.forEach((_v, d) => dates.add(d)));

    const header = ["date"];
    if (ga) header.push("sessions", "users", "pageviews");
    if (gsc) header.push("clicks", "impressions", "position");
    const lines = [`Insights,${bundle.siteName}`, `Range,${from} to ${to}`, "", header.join(",")];
    for (const d of [...dates].sort()) {
      const row = [d];
      if (ga) row.push(String(gaS!.get(d) ?? 0), String(gaU!.get(d) ?? 0), String(gaV!.get(d) ?? 0));
      if (gsc) row.push(String(gcC!.get(d) ?? 0), String(gcI!.get(d) ?? 0), String((gcP!.get(d) ?? 0).toFixed(1)));
      lines.push(row.join(","));
    }
    download(`insights-${bundle.siteName}-${to}.csv`, lines.join("\n"), "text/csv");
  }

  async function exportPdf() {
    if (!bundle) return;
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF();
    const M = 14;
    let y = 18;
    doc.setFontSize(18);
    doc.text("Insights report", M, y);
    y += 7;
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`${bundle.siteName}  ·  ${from} to ${to}`, M, y);
    y += 9;
    doc.setTextColor(30);
    doc.setFontSize(11);
    for (const k of overviewKpis) {
      doc.text(`${k.label}: ${k.value}${k.delta !== null ? `  (${k.delta >= 0 ? "+" : ""}${k.delta.toFixed(0)}%)` : ""}`, M, y);
      y += 6;
    }
    y += 3;
    const after = () =>
      ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 8;
    if (bundle.gsc && bundle.gsc.topQueries.length) {
      autoTable(doc, {
        startY: y,
        head: [["Top keyword", "Clicks", "Impr", "Pos"]],
        body: bundle.gsc.topQueries.map((q) => [q.query, fmt(q.clicks), fmt(q.impressions), q.position.toFixed(1)]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [34, 164, 93] },
      });
      y = after();
    }
    if (bundle.ga && bundle.ga.topPages.length) {
      autoTable(doc, {
        startY: y,
        head: [["Top page", "Views"]],
        body: bundle.ga.topPages.map((p) => [p.page || "/", fmt(p.views)]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [34, 164, 93] },
      });
      y = after();
    }
    if (bundle.blog.length) {
      autoTable(doc, {
        startY: y,
        head: [["Post", "Views", "Clicks", "Pos", "Status"]],
        body: bundle.blog.map((b) => [
          b.title,
          fmt(b.views),
          fmt(b.clicks),
          b.position ? b.position.toFixed(1) : "-",
          STATUS[b.status].label,
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [34, 164, 93] },
      });
    }
    doc.save(`insights-${bundle.siteName}-${to}.pdf`);
  }

  // KPIs used on Overview + in the PDF. Cheap to compute; no memo needed.
  const overviewKpis: Kpi[] = [];
  if (bundle && from) {
    if (bundle.ga) {
      overviewKpis.push(computeKpi("Sessions", bundle.ga.sessions, from, to));
      overviewKpis.push(computeKpi("Users", bundle.ga.users, from, to));
    }
    if (bundle.gsc) {
      overviewKpis.push(computeKpi("Search clicks", bundle.gsc.clicks, from, to));
      overviewKpis.push(
        computeKpi("Avg position", bundle.gsc.position, from, to, { avg: true, lowerIsBetter: true }),
      );
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-full animate-pulse rounded bg-[#f1f1f1]" />
        <Skeleton />
      </div>
    );
  }
  if (error || !bundle) {
    return (
      <div className="card grid place-items-center gap-3 px-6 py-12 text-center">
        <p className="text-sm text-muted">{error ?? "No data."}</p>
        <button type="button" onClick={() => void load()} className="btn btn-secondary btn-sm">Retry</button>
      </div>
    );
  }

  if (bundle.gated) {
    return (
      <div className="card card-pad text-center">
        <h3 className="text-lg font-semibold text-foreground">Insights is a Pro feature</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Upgrade to Pro or Scale to connect Google Analytics and Search Console, and track every
          published post’s rankings and traffic.
        </p>
        <a href="/dashboard" className="btn btn-primary mt-5">View plans</a>
      </div>
    );
  }

  const showControls = ["overview", "traffic", "search"].includes(tab);

  return (
    <div>
      {/* Toolbar: range + export + sync */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={active ? "page" : undefined}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold outline-none transition-colors ${
                  active ? "border-[var(--brand)] text-foreground" : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>
        <div className="flex items-center gap-2 pb-1">
          {configured && (
            <>
              <button type="button" onClick={exportCsv} className="btn btn-ghost btn-sm">CSV</button>
              <button type="button" onClick={() => void exportPdf()} className="btn btn-ghost btn-sm">PDF</button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const fd = new FormData();
              fd.set("siteId", siteId);
              void runAction(syncSiteAction, fd);
            }}
            className="btn btn-secondary btn-sm"
          >
            {busy ? <><span className="spinner" /> Syncing…</> : "Sync now"}
          </button>
        </div>
      </div>
      <div className="-mt-px border-b border-border" />

      {/* Date range */}
      {showControls && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-lg border border-border bg-white p-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setMode(r)}
                className={`num rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  mode === r ? "bg-[var(--brand-tint)] text-[var(--brand-ink)]" : "text-muted hover:text-foreground"
                }`}
              >
                {r}d
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMode("custom")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                mode === "custom" ? "bg-[var(--brand-tint)] text-[var(--brand-ink)]" : "text-muted hover:text-foreground"
              }`}
            >
              Custom
            </button>
          </div>
          {mode === "custom" && (
            <div className="flex items-center gap-2 text-xs text-muted">
              <input
                type="date"
                value={customFrom}
                max={customTo || maxDate}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="input !w-auto !py-1 text-xs"
                aria-label="From date"
              />
              <span>to</span>
              <input
                type="date"
                value={customTo}
                min={customFrom}
                max={maxDate}
                onChange={(e) => setCustomTo(e.target.value)}
                className="input !w-auto !py-1 text-xs"
                aria-label="To date"
              />
            </div>
          )}
          <span className="num text-xs text-[#a1a1aa]">{fmtDate(from)} to {fmtDate(to)}</span>
        </div>
      )}

      <div className={`mt-6 transition-opacity ${busy ? "pointer-events-none opacity-50" : ""}`}>
        {tab === "overview" && <OverviewTab bundle={bundle} kpis={overviewKpis} from={from} to={to} />}
        {tab === "traffic" && <TrafficTab bundle={bundle} from={from} to={to} />}
        {tab === "search" && <SearchTab bundle={bundle} from={from} to={to} />}
        {tab === "blog" && <BlogTab bundle={bundle} siteId={siteId} />}
        {tab === "connections" && (
          <ConnectionsTab bundle={bundle} siteId={siteId} onChange={load} setBusy={setBusy} />
        )}
      </div>
    </div>
  );
}

/* -------------------------------- tabs ------------------------------------ */

function OverviewTab({ bundle, kpis, from, to }: { bundle: InsightsBundle; kpis: Kpi[]; from: string; to: string }) {
  const gaS = bundle.ga ? inRange(bundle.ga.sessions, from, to) : null;
  const gcC = bundle.gsc ? inRange(bundle.gsc.clicks, from, to) : null;
  const noData = kpis.length > 0 && kpis.every((k) => k.points.every((v) => v === 0));
  return (
    <div className="space-y-4">
      {kpis.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((k) => (
            <KpiTile key={k.label} k={k} />
          ))}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {gaS && <ChartCard title="Sessions" total={fmt(sumSeries(gaS))} series={gaS} />}
        {gcC && <ChartCard title="Search clicks" total={fmt(sumSeries(gcC))} series={gcC} />}
      </div>
      {noData && <Empty label="No data in this range. Try a wider range or run a sync." />}
    </div>
  );
}

function TrafficTab({ bundle, from, to }: { bundle: InsightsBundle; from: string; to: string }) {
  if (!bundle.ga) return <Empty label="Google Analytics is not connected." />;
  const sessions = inRange(bundle.ga.sessions, from, to);
  const users = inRange(bundle.ga.users, from, to);
  const pageviews = inRange(bundle.ga.pageviews, from, to);
  if (sessions.length === 0) return <Empty label="No Analytics data in this range." />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <KpiTile k={computeKpi("Sessions", bundle.ga.sessions, from, to)} />
        <KpiTile k={computeKpi("Users", bundle.ga.users, from, to)} />
        <KpiTile k={computeKpi("Pageviews", bundle.ga.pageviews, from, to)} />
      </div>
      <ChartCard title="Sessions over time" total={fmt(sumSeries(sessions))} series={sessions} />
      {bundle.ga.topPages.length > 0 && (
        <div>
          <p className="ledger-label mb-2">Top pages · last 28 days</p>
          <Table
            columns={[{ label: "Page" }, { label: "Views", numeric: true }]}
            rows={bundle.ga.topPages.map((p) => [
              <span key="p" className="block truncate text-foreground" title={p.page || "/"}>{p.page || "/"}</span>,
              fmt(p.views),
            ])}
          />
        </div>
      )}
      {pageviews.length === 0 && users.length === 0 && null}
    </div>
  );
}

function SearchTab({ bundle, from, to }: { bundle: InsightsBundle; from: string; to: string }) {
  if (!bundle.gsc) return <Empty label="Search Console is not connected." />;
  const clicks = inRange(bundle.gsc.clicks, from, to);
  if (clicks.length === 0) return <Empty label="No Search Console data in this range." />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <KpiTile k={computeKpi("Clicks", bundle.gsc.clicks, from, to)} />
        <KpiTile k={computeKpi("Impressions", bundle.gsc.impressions, from, to)} />
        <KpiTile k={computeKpi("Avg position", bundle.gsc.position, from, to, { avg: true, lowerIsBetter: true })} />
      </div>
      <ChartCard title="Clicks over time" total={fmt(sumSeries(clicks))} series={clicks} />
      {bundle.gsc.topQueries.length > 0 && (
        <div>
          <p className="ledger-label mb-2">Top keywords · last 28 days</p>
          <Table
            columns={[
              { label: "Query" },
              { label: "Clicks", numeric: true },
              { label: "Impr.", numeric: true },
              { label: "Pos.", numeric: true },
            ]}
            rows={bundle.gsc.topQueries.map((q) => [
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

function BlogTab({ bundle, siteId }: { bundle: InsightsBundle; siteId: string }) {
  if (bundle.blog.length === 0) return <Empty label="No published posts yet." />;
  return (
    <Table
      columns={[
        { label: "Post" },
        { label: "Views", numeric: true },
        { label: "Clicks", numeric: true },
        { label: "Impr.", numeric: true },
        { label: "Pos.", numeric: true },
        { label: "Keyword" },
        { label: "Status" },
      ]}
      rows={bundle.blog.map((b) => [
        <a
          key="t"
          href={`/dashboard/sites/${siteId}/posts/${b.postId}`}
          className="block truncate font-medium text-foreground hover:text-[var(--brand-ink)]"
          title={b.url ?? b.title}
        >
          {b.title}
        </a>,
        b.views ? fmt(b.views) : "—",
        b.clicks ? fmt(b.clicks) : "—",
        b.impressions ? fmt(b.impressions) : "—",
        b.position !== null && b.position > 0 ? b.position.toFixed(1) : "—",
        <span key="k" className="block truncate text-[#3f3f46]">{b.topQuery?.query || "—"}</span>,
        <span key="s" className={`badge ${STATUS[b.status].badge}`}>{STATUS[b.status].label}</span>,
      ])}
    />
  );
}

function ConnectionsTab({
  bundle,
  siteId,
  onChange,
  setBusy,
}: {
  bundle: InsightsBundle;
  siteId: string;
  onChange: () => Promise<void>;
  setBusy: (v: boolean) => void;
}) {
  const byProvider = new Map(bundle.connections.map((c) => [c.provider, c]));
  const live = providersForPhase(1);
  const upcoming: ProviderDef[] = [PROVIDERS.google_ads, PROVIDERS.meta_ads, PROVIDERS.google_business];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {live.map((p) => (
          <ConnectionCard
            key={p.id}
            provider={p}
            siteId={siteId}
            connection={byProvider.get(p.id)}
            canManage={bundle.canManage}
            onChange={onChange}
            setBusy={setBusy}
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

function ConnectionCard({
  provider,
  siteId,
  connection,
  canManage,
  onChange,
  setBusy,
}: {
  provider: ProviderDef;
  siteId: string;
  connection?: InsightsBundle["connections"][number];
  canManage: boolean;
  onChange: () => Promise<void>;
  setBusy: (v: boolean) => void;
}) {
  const connected = !!connection;
  const chosen = connection?.externalAccountId;
  const needsAccount = connected && !chosen;
  const noun = provider.id === "google_analytics" ? "property" : "site";

  const [options, setOptions] = useState<{ id: string; name: string }[] | null>(null);
  const [optErr, setOptErr] = useState(false);
  const [pick, setPick] = useState("");

  useEffect(() => {
    if (!needsAccount || !canManage) return;
    let alive = true;
    fetch(`/api/sites/${siteId}/insights/accounts?provider=${provider.id}`)
      .then((r) => r.json())
      .then((d: { options?: { id: string; name: string }[]; error?: string | null }) => {
        if (!alive) return;
        setOptions(d.options ?? []);
        setOptErr(!!d.error);
      })
      .catch(() => alive && setOptErr(true));
    return () => {
      alive = false;
    };
  }, [needsAccount, canManage, siteId, provider.id]);

  async function save() {
    if (!pick) return;
    setBusy(true);
    const fd = new FormData();
    fd.set("siteId", siteId);
    fd.set("provider", provider.id);
    fd.set("accountId", pick);
    try {
      await setIntegrationAccountAction(fd);
      await onChange();
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    const fd = new FormData();
    fd.set("siteId", siteId);
    fd.set("provider", provider.id);
    try {
      await disconnectIntegrationAction(fd);
      await onChange();
    } finally {
      setBusy(false);
    }
  }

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
              {options === null && !optErr ? (
                <p className="text-xs text-muted"><span className="spinner" /> Loading {noun}s…</p>
              ) : options && options.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select value={pick} onChange={(e) => setPick(e.target.value)} className="select !w-auto flex-1 !py-1.5 text-xs" aria-label={`Choose a ${noun}`}>
                    <option value="" disabled>Choose a {noun}…</option>
                    {options.map((o) => (
                      <option key={o.id} value={o.id}>{o.name}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => void save()} className="btn btn-primary btn-sm">Save</button>
                </div>
              ) : (
                <p className="text-xs font-medium text-[#b45309]">
                  {optErr ? "Couldn’t load accounts. Try reconnecting." : `No ${noun} found for this login.`}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1.5 text-xs font-medium text-[#b45309]">Waiting for an admin to choose a {noun}.</p>
          )}
          {canManage && (
            <button type="button" onClick={() => void disconnect()} className="mt-3 text-xs font-semibold text-muted underline-offset-2 hover:text-[#b91c1c] hover:underline">
              Disconnect
            </button>
          )}
        </div>
      )}
    </div>
  );
}
