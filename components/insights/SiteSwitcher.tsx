"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Site = { id: string; name: string };

// Lets a user with several connected domains jump between their Insights. Native
// button + menu with outside-click and Escape to close; the menu escapes the
// header's stacking context via a high z-index, positioned relative to the
// trigger (the page container isn't overflow-clipped).
export default function SiteSwitcher({
  sites,
  currentId,
  currentName,
}: {
  sites: Site[];
  currentId: string;
  currentName: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !single && setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={single}
        className="group flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-left transition-colors hover:bg-[#fafafa] disabled:cursor-default disabled:hover:bg-white"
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
        {!single && (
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
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+6px)] z-50 max-h-80 w-64 overflow-y-auto rounded-xl border border-border bg-white p-1 shadow-[0_12px_32px_-12px_rgba(24,24,27,0.18)]"
        >
          <p className="ledger-label px-2.5 pb-1 pt-2">Your sites</p>
          {sites.map((s) => {
            const active = s.id === currentId;
            return (
              <Link
                key={s.id}
                href={`/dashboard/sites/${s.id}/insights`}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                  active ? "bg-[var(--brand-tint)] font-semibold text-[var(--brand-ink)]" : "text-foreground hover:bg-[#f4f4f5]"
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
                {active && (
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
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
