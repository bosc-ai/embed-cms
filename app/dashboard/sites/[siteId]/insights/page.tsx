import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapability } from "@/lib/account";
import { getOwnedSite } from "@/lib/integrations/store";
import InsightsPanel from "@/components/insights/InsightsPanel";

export const dynamic = "force-dynamic";

// Standalone Insights route. The primary experience is the in-place view inside
// the dashboard; this page backs deep links and the OAuth connect return.
export default async function InsightsPage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const account = await requireCapability("view_insights");
  const { siteId } = await params;
  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) notFound();

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <Link
          href={`/dashboard/sites/${siteId}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <polyline points="15 18 9 12 15 6" />
          </svg>
          {site.name}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Insights</h1>
        <div className="mt-6">
          <InsightsPanel siteId={siteId} />
        </div>
      </div>
    </div>
  );
}
