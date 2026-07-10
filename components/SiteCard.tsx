"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowClockwiseIcon } from "@phosphor-icons/react/dist/ssr";
import { verifySiteConnectionAction } from "@/lib/actions";

type Site = {
  id: string;
  name: string;
  themeColor: string;
  domain: string | null;
  blogBaseUrl: string | null;
  customDomain: string | null;
  verified: boolean;
  liveCount: number;
  draftCount: number;
};

export default function SiteCard({ site }: { site: Site }) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const domain = site.domain || site.blogBaseUrl || site.customDomain;

  async function sync() {
    if (!domain) {
      setResult({ ok: false, text: "Add your website domain first, then Sync can re-check the embed." });
      return;
    }
    setSyncing(true);
    setResult(null);
    try {
      const res = await verifySiteConnectionAction(site.id, domain);
      setResult({ ok: Boolean(res.ok), text: (res.ok ? res.message : res.error) ?? "Done." });
      router.refresh();
    } catch {
      setResult({ ok: false, text: "Couldn't reach your site. Try again in a moment." });
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="relative rounded-xl border border-[#e4e4e7] bg-white p-[18px] transition hover:border-[#c9c9cd]">
      <Link href={`/dashboard/sites/${site.id}`} aria-label={`Open ${site.name}`} className="absolute inset-0 rounded-xl" />

      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[14px] font-bold text-[#18181b]">
          <span className="h-[9px] w-[9px] shrink-0 rounded-full" style={{ background: site.themeColor }} />
          <span className="truncate">{site.name}</span>
        </span>
        <span
          className={`num shrink-0 rounded-full px-2 py-[3px] text-[10px] font-bold tracking-[0.03em] ${
            site.verified
              ? "bg-[#ecfdf3] text-[#167a45]"
              : "bg-[#fef3c7] text-[#b45309]"
          }`}
        >
          {site.verified ? "CONNECTED" : "FINISH SETUP"}
        </span>
      </div>

      <p className="mt-2 num text-[11.5px] text-[#a1a1aa]">{domain ?? "no domain yet"}</p>

      {site.verified ? (
        <div className="mt-3.5 flex items-center gap-4 text-[12px] text-[#71717a]">
          <span>
            <b className="num text-[#18181b]">{site.liveCount}</b> live
          </span>
          <span>
            <b className="num text-[#18181b]">{site.draftCount}</b> drafts
          </span>
        </div>
      ) : (
        <p className="mt-3.5 text-[12px] text-[#71717a]">
          Snippet not detected yet —{" "}
          <span className="relative z-10 font-semibold text-[#167a45]">open setup →</span>
        </p>
      )}

      {result && (
        <p
          className={`relative z-10 mt-3 rounded-lg px-3 py-2 text-[11.5px] font-medium ${
            result.ok ? "bg-[#ecfdf3] text-[#167a45]" : "bg-[#fef9ec] text-[#b45309]"
          }`}
        >
          {result.text}
        </p>
      )}

      <div className="relative z-10 mt-4 flex items-center justify-between border-t border-[#f2f2f0] pt-3">
        <span className="num text-[11px] text-[#a1a1aa]">
          {site.liveCount + site.draftCount} post{site.liveCount + site.draftCount === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          onClick={sync}
          disabled={syncing}
          title="Re-check the live connection"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4e4e7] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#52525b] transition hover:bg-[#f7f7f6] disabled:opacity-60"
        >
          {syncing ? <span className="spinner" /> : <ArrowClockwiseIcon size={13} />}
          {syncing ? "Checking…" : "Sync"}
        </button>
      </div>
    </div>
  );
}
