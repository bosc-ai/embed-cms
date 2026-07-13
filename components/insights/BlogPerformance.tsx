import Link from "next/link";
import { getBlogPerformance, type BlogStatus } from "@/lib/integrations/metrics";

const STATUS: Record<BlogStatus, { label: string; cls: string; title: string }> = {
  ranking: {
    label: "Ranking",
    cls: "bg-[#ecfdf3] text-[#167a45]",
    title: "Appearing in search with an average position in the top 20.",
  },
  indexed: {
    label: "Indexed",
    cls: "bg-amber-50 text-amber-700",
    title: "Getting impressions, but ranking below position 20.",
  },
  none: {
    label: "No data",
    cls: "bg-zinc-100 text-zinc-500",
    title: "No search impressions yet — new, unindexed, or URL not matched.",
  },
};

function num(v: number): string {
  return v ? Math.round(v).toLocaleString("en-US") : "—";
}

export default async function BlogPerformance({
  siteId,
  site,
}: {
  siteId: string;
  site: { blogBaseUrl: string | null; customDomain: string | null };
}) {
  const { base, rows } = await getBlogPerformance(siteId, site);
  if (rows.length === 0) return null; // no published posts to attribute

  return (
    <section className="mt-10">
      <h2 className="text-lg font-bold text-zinc-900">Blog performance</h2>
      <p className="mb-4 text-xs text-zinc-400">
        Every published post, matched to its Search Console rankings and Analytics traffic.
      </p>

      {!base && (
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Set this site’s blog URL in Settings so posts can be matched to their live rankings.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              <th className="px-4 py-2 text-left">Post</th>
              <th className="px-4 py-2 text-right">Views</th>
              <th className="px-4 py-2 text-right">Clicks</th>
              <th className="px-4 py-2 text-right">Impr.</th>
              <th className="px-4 py-2 text-right">Pos.</th>
              <th className="px-4 py-2 text-left">Top keyword</th>
              <th className="px-4 py-2 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const s = STATUS[r.status];
              return (
                <tr key={r.postId} className="border-b border-zinc-50 last:border-0">
                  <td className="max-w-0 px-4 py-2.5">
                    <Link
                      href={`/dashboard/sites/${siteId}/posts/${r.postId}`}
                      className="block truncate font-medium text-zinc-800 hover:text-[#167a45]"
                      title={r.url ?? r.title}
                    >
                      {r.title}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-zinc-600">{num(r.views)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-zinc-600">{num(r.clicks)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-zinc-600">{num(r.impressions)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-zinc-600">
                    {r.position !== null && r.position > 0 ? r.position.toFixed(1) : "—"}
                  </td>
                  <td className="max-w-0 px-4 py-2.5">
                    <span className="block truncate text-zinc-600">{r.topQuery?.query || "—"}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      title={s.title}
                      className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${s.cls}`}
                    >
                      {s.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
