"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Site = { id: string; name: string };

// Lets a user with several connected domains jump between their Insights.
// Navigation runs through a transition so the chosen site shows an immediate
// spinner instead of a dead click.
export default function SiteSwitcher({
  sites,
  currentId,
  currentName,
}: {
  sites: Site[];
  currentId: string;
  currentName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  // Reset once we land on the new site. Adjusting state during render (rather
  // than in an effect) is React's recommended way to reset on a prop change.
  const [lastSite, setLastSite] = useState(currentId);
  if (currentId !== lastSite) {
    setLastSite(currentId);
    setPendingId(null);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const single = sites.length <= 1;

  function goto(id: string) {
    if (id === currentId) {
      setOpen(false);
      return;
    }
    setPendingId(id);
    startTransition(() => router.push(`/dashboard/sites/${id}/insights`, { scroll: false }));
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !single && setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={single}
        className="group flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-left outline-none transition-colors hover:bg-[#fafafa] disabled:cursor-default disabled:hover:bg-white"
      >
        <span
          className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-bold text-white"
          style={{ background: "var(--brand)" }}
          aria-hidden
        >
          {currentName.slice(0, 1).toUpperCase()}
        </span>
        <span className="max-w-[11rem] truncate text-sm font-semibold text-foreground">
          {currentName}
        </span>
        {isPending ? (
          <span className="spinner" aria-hidden />
        ) : !single ? (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            className={`shrink-0 text-[#a1a1aa] transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        ) : null}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+6px)] z-50 max-h-80 w-64 overflow-y-auto rounded-xl border border-border bg-white p-1 shadow-[0_12px_32px_-12px_rgba(24,24,27,0.18)]"
        >
          <p className="ledger-label px-2.5 pb-1 pt-2">Your sites</p>
          {sites.map((s) => {
            const active = s.id === currentId;
            const loading = isPending && pendingId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="menuitem"
                onClick={() => goto(s.id)}
                onMouseEnter={() => router.prefetch(`/dashboard/sites/${s.id}/insights`)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm outline-none transition-colors ${
                  active
                    ? "bg-[var(--brand-tint)] font-semibold text-[var(--brand-ink)]"
                    : "text-foreground hover:bg-[#f4f4f5]"
                }`}
              >
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded text-[10px] font-bold ${
                    active ? "text-white" : "bg-[#f4f4f5] text-[#71717a]"
                  }`}
                  style={active ? { background: "var(--brand)" } : undefined}
                  aria-hidden
                >
                  {s.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="truncate">{s.name}</span>
                {loading ? (
                  <span className="spinner ml-auto" aria-hidden />
                ) : active ? (
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    className="ml-auto shrink-0"
                    aria-hidden
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
