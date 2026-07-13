import Link from "next/link";
import { getBlogPerformance, type BlogStatus } from "@/lib/integrations/metrics";

const STATUS: Record<BlogStatus, { label: string; badge: string; title: string }> = {
  ranking: {
    label: "Ranking",
    badge: "badge-green",
    title: "Appearing in search with an average position in the top 20.",
  },
  indexed: {
    label: "Indexed",
    badge: "badge-amber",
    title: "Getting impressions, but ranking below position 20.",
  },
  none: {
    label: "No data",
    badge: "badge-zinc",
    title: "No search impressions yet: new, unindexed, or URL not matched.",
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

  if (rows.length === 0) {
    return (
      <div className="card grid place-items-center px-6 py-12 text-center">
        <p className="text-sm text-muted">No published posts yet. Publish a post to track its rankings.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!base && (
        <div
          className="rounded-xl border px-4 py-3 text-sm"
          style={{ background: "#fffbeb", borderColor: "#fde68a", color: "#92400e" }}
        >
          Set this site’s blog URL in Settings so posts can be matched to their live rankings.
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="ledger-label px-4 py-2.5 pl-5 text-left">Post</th>
                <th className="ledger-label px-4 py-2.5 text-right">Views</th>
                <th className="ledger-label px-4 py-2.5 text-right">Clicks</th>
                <th className="ledger-label px-4 py-2.5 text-right">Impr.</th>
                <th className="ledger-label px-4 py-2.5 text-right">Pos.</th>
                <th className="ledger-label px-4 py-2.5 text-left">Top keyword</th>
                <th className="ledger-label px-4 py-2.5 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const s = STATUS[r.status];
                return (
                  <tr key={r.postId} className="border-b border-[#f4f4f5] transition-colors last:border-0 hover:bg-[#fafafa]">
                    <td className="max-w-0 px-4 py-3 pl-5">
                      <Link
                        href={`/dashboard/sites/${siteId}/posts/${r.postId}`}
                        className="block truncate font-medium text-foreground hover:text-[var(--brand-ink)]"
                        title={r.url ?? r.title}
                      >
                        {r.title}
                      </Link>
                    </td>
                    <td className="num px-4 py-3 text-right text-[#3f3f46]">{num(r.views)}</td>
                    <td className="num px-4 py-3 text-right text-[#3f3f46]">{num(r.clicks)}</td>
                    <td className="num px-4 py-3 text-right text-[#3f3f46]">{num(r.impressions)}</td>
                    <td className="num px-4 py-3 text-right text-[#3f3f46]">
                      {r.position !== null && r.position > 0 ? r.position.toFixed(1) : "—"}
                    </td>
                    <td className="max-w-0 px-4 py-3">
                      <span className="block truncate text-[#3f3f46]">{r.topQuery?.query || "—"}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${s.badge}`} title={s.title}>{s.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
