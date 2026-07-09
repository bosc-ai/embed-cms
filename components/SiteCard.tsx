"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { verifySiteConnectionAction } from "@/lib/actions";

type Site = {
  id: string;
  name: string;
  themeColor: string;
  domain: string | null;
  blogBaseUrl: string | null;
  customDomain: string | null;
  verified: boolean;
  totalPosts: number;
  hasPublished: boolean;
};

export default function SiteCard({ site }: { site: Site }) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const steps = [
    { label: "Site created", done: true },
    { label: "Add your website domain", done: Boolean(site.domain || site.blogBaseUrl || site.customDomain) },
    { label: "Install & verify the embed", done: site.verified },
    { label: "Publish your first post", done: site.hasPublished },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length;
  const remaining = steps.length - doneCount;
  const pct = Math.round((doneCount / steps.length) * 100);

  async function sync() {
    const target = site.domain || site.blogBaseUrl || site.customDomain;
    if (!target) {
      setResult({ ok: false, text: "Add your website domain first — then Sync can re-check the embed." });
      return;
    }
    setSyncing(true);
    setResult(null);
    try {
      const res = await verifySiteConnectionAction(site.id, target);
      setResult({ ok: Boolean(res.ok), text: (res.ok ? res.message : res.error) ?? "Done." });
      router.refresh(); // re-pull the checklist from fresh state
    } catch {
      setResult({ ok: false, text: "Couldn't reach your site. Try again in a moment." });
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="card card-pad relative transition hover:-translate-y-0.5 hover:shadow-md">
      {/* Stretched link: the whole card opens the site, except the Sync button below. */}
      <Link href={`/dashboard/sites/${site.id}`} aria-label={`Open ${site.name}`} className="absolute inset-0 rounded-2xl" />

      <div className="flex items-center gap-2.5">
        <span className="h-3 w-3 rounded-full" style={{ background: site.themeColor }} />
        <h3 className="font-semibold">{site.name}</h3>
        <span
          className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            allDone ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
          }`}
        >
          {allDone ? (
            <>
              <CheckCircleIcon size={12} weight="fill" /> Ready
            </>
          ) : (
            `Setup ${doneCount}/${steps.length}`
          )}
        </span>
      </div>

      {site.domain && <p className="mt-1 text-sm text-zinc-500">{site.domain}</p>}

      {/* Progress bar */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
      </div>

      {/* Checklist */}
      <ul className="mt-3 space-y-1.5">
        {steps.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-xs">
            {s.done ? (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            ) : (
              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-zinc-300" />
            )}
            <span className={s.done ? "text-zinc-500" : "font-semibold text-zinc-700"}>{s.label}</span>
          </li>
        ))}
      </ul>

      {/* Sync result */}
      {result && (
        <p
          className={`relative z-10 mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
            result.ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          {result.text}
        </p>
      )}

      {/* Footer: summary + Sync */}
      <div className="mt-3 flex items-center justify-between">
        <p className="text-xs text-zinc-400">
          {site.totalPosts} post{site.totalPosts === 1 ? "" : "s"} · {allDone ? "all set" : `${remaining} step${remaining === 1 ? "" : "s"} left`}
        </p>
        <button
          type="button"
          onClick={sync}
          disabled={syncing}
          title="Re-check the live connection"
          className="relative z-10 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50 disabled:opacity-60"
        >
          {syncing ? (
            <span className="spinner" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
          )}
          {syncing ? "Checking…" : "Sync"}
        </button>
      </div>
    </div>
  );
}
