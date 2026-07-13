"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

const ANALYTICS_VIEWS = new Set(["overview", "traffic", "search"]);
const RANGES = [7, 28, 90] as const;

type Tab = { id: string; label: string };

// Client-driven tab + date-range navigation with immediate feedback: the
// clicked control highlights optimistically, a top progress bar runs while the
// server render is in flight, and the content dims until it arrives. Routes are
// prefetched so the transitions are as fast as the data allows.
export default function InsightsNav({
  siteId,
  tabs,
  view,
  range,
  children,
}: {
  siteId: string;
  tabs: Tab[];
  view: string;
  range: number;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [target, setTarget] = useState<{ view: string; range: number } | null>(null);

  const activeView = target?.view ?? view;
  const activeRange = target?.range ?? range;
  const showRange = ANALYTICS_VIEWS.has(activeView);

  const href = (v: string, r: number) =>
    `/dashboard/sites/${siteId}/insights?view=${v}&range=${r}`;

  // Clear the optimistic state once the server catches up to the new URL.
  // Adjusting state during render is the recommended pattern for resetting on a
  // prop change, and avoids a cascading effect render.
  const [lastUrl, setLastUrl] = useState(`${view}|${range}`);
  const url = `${view}|${range}`;
  if (url !== lastUrl) {
    setLastUrl(url);
    setTarget(null);
  }

  // Warm every tab so switching is fast.
  useEffect(() => {
    for (const t of tabs) router.prefetch(href(t.id, activeRange));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function go(v: string, r: number) {
    if (v === view && r === range && !target) return;
    setTarget({ view: v, range: r });
    startTransition(() => router.push(href(v, r), { scroll: false }));
  }

  return (
    <div>
      <style>{`
        @keyframes insights-slide { 0% { transform: translateX(-120%); } 100% { transform: translateX(360%); } }
        .insights-bar { animation: insights-slide 1.05s cubic-bezier(0.65,0,0.35,1) infinite; }
        @media (prefers-reduced-motion: reduce) { .insights-bar { animation: none; opacity: 0; } }
      `}</style>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <nav className="flex gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const active = t.id === activeView;
            const loading = isPending && target?.view === t.id && t.id !== view;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => go(t.id, activeRange)}
                onMouseEnter={() => router.prefetch(href(t.id, activeRange))}
                aria-current={active ? "page" : undefined}
                className={`-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold outline-none transition-colors focus-visible:text-foreground ${
                  active
                    ? "border-[var(--brand)] text-foreground"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {t.label}
                {loading && <span className="spinner" aria-hidden />}
              </button>
            );
          })}
        </nav>

        {showRange && (
          <div className="mb-2 flex items-center rounded-lg border border-border bg-white p-0.5">
            {RANGES.map((r) => {
              const active = r === activeRange;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => go(activeView, r)}
                  className={`num rounded-md px-2.5 py-1 text-xs font-semibold outline-none transition-colors ${
                    active
                      ? "bg-[var(--brand-tint)] text-[var(--brand-ink)]"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {r}d
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Top progress bar — reserves 3px so there's no layout shift. */}
      <div className="relative h-[3px] w-full overflow-hidden" aria-hidden>
        {isPending && (
          <div className="absolute inset-0 bg-[var(--brand-tint)]">
            <div className="insights-bar absolute inset-y-0 w-1/3 rounded-full bg-[var(--brand)]" />
          </div>
        )}
      </div>

      <div
        aria-busy={isPending}
        className={`mt-6 transition-opacity duration-200 ${
          isPending ? "pointer-events-none opacity-45" : "opacity-100"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
