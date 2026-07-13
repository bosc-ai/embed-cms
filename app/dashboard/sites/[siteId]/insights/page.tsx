import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCapability, accountCan } from "@/lib/account";
import { getOwnedSite, listConnections } from "@/lib/integrations/store";
import { PROVIDERS, providersForPhase, type ProviderDef } from "@/lib/integrations/providers";
import { loadAccountOptions, type ExternalAccount } from "@/lib/integrations/google";
import {
  disconnectIntegrationAction,
  setIntegrationAccountAction,
} from "@/lib/integrations/actions";
import InsightsData from "@/components/insights/InsightsData";
import BlogPerformance from "@/components/insights/BlogPerformance";

export const dynamic = "force-dynamic";

const CONNECT_MESSAGES: Record<string, string> = {
  forbidden: "You don't have permission to connect data sources.",
  not_configured: "That source isn't configured yet — add its API credentials in the environment.",
  connect_failed: "We couldn't finish connecting. Please try again.",
  cancelled: "Connection cancelled.",
  access_denied: "Access was denied on the provider's consent screen.",
};

type AccountOptions = { options: ExternalAccount[]; error: string | null };

export default async function InsightsPage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const account = await requireCapability("view_insights");
  const { siteId } = await params;
  const { connected, error } = await searchParams;

  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) notFound();

  const hasInsights =
    account.isPlatformAdmin || account.plan === "pro" || account.plan === "scale";
  const canManage = accountCan(account, "manage_analytics");

  const connections = hasInsights ? await listConnections(siteId) : [];
  const byProvider = new Map(connections.map((c) => [c.provider, c]));

  // Phase 1 sources are live now; later phases stay visible but disabled.
  const live = providersForPhase(1);
  const upcoming: ProviderDef[] = [
    PROVIDERS.google_ads,
    PROVIDERS.meta_ads,
    PROVIDERS.google_business,
  ];

  // For connected sources that still need a property/site chosen, load the
  // pickable options (in parallel, tolerant of per-source failures).
  const optionEntries = await Promise.all(
    live
      .filter((p) => {
        const c = byProvider.get(p.id);
        return c && !c.externalAccountId;
      })
      .map(async (p) => [p.id, await loadAccountOptions(siteId, p.id)] as const),
  );
  const optionsMap = new Map<string, AccountOptions>(optionEntries);

  const gaConfigured = !!byProvider.get("google_analytics")?.externalAccountId;
  const gscConfigured = !!byProvider.get("google_search_console")?.externalAccountId;
  const lastSynced =
    connections
      .map((c) => c.lastSyncedAt)
      .filter((v): v is string => !!v)
      .sort()
      .pop() ?? null;

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href={`/dashboard/sites/${siteId}`}
              className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-800"
            >
              <span aria-hidden>←</span> {site.name}
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Insights</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Connect this site’s marketing accounts to see traffic, rankings and ad
              performance in one place.
            </p>
          </div>
        </div>

        {/* Flash messages */}
        {connected && (
          <div className="mb-5 rounded-xl border border-[#c9e9d4] bg-[#ecfdf3] px-4 py-3 text-sm font-medium text-[#146c3a]">
            Connected {PROVIDERS[connected as keyof typeof PROVIDERS]?.label ?? "source"}.
            Next you’ll choose which account to track.
          </div>
        )}
        {error && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {CONNECT_MESSAGES[error] ?? "Something went wrong connecting that source."}
          </div>
        )}

        {/* Plan gate */}
        {!hasInsights ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-zinc-900">Insights is a Pro feature</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
              Upgrade to Pro or Scale to connect Google Analytics, Search Console and your
              ad accounts, and track every published post’s performance.
            </p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex items-center rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
            >
              View plans
            </Link>
          </div>
        ) : (
          <>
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

            {(gaConfigured || gscConfigured) && (
              <>
                <InsightsData
                  siteId={siteId}
                  gaConfigured={gaConfigured}
                  gscConfigured={gscConfigured}
                  canManage={canManage}
                  lastSyncedAt={lastSynced}
                />
                <BlogPerformance siteId={siteId} site={site} />
              </>
            )}

            <p className="mb-3 mt-9 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Coming in later phases
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              {upcoming.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-dashed border-zinc-200 bg-white/60 p-5 opacity-70"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-700">{p.label}</h3>
                    <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                      Phase {p.phase}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{p.blurb}</p>
                </div>
              ))}
            </div>
          </>
        )}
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
  accountOptions?: AccountOptions;
}) {
  const connected = !!connection;
  const chosen = connection?.externalAccountId;
  const noun = provider.id === "google_analytics" ? "property" : "site";

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-zinc-900">{provider.label}</h3>
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">{provider.blurb}</p>
        </div>
        {connected && (
          <span className="shrink-0 rounded-md bg-[#ecfdf3] px-2 py-0.5 text-[11px] font-semibold text-[#167a45]">
            Connected
          </span>
        )}
      </div>

      {!connected ? (
        <div className="mt-4">
          {canManage ? (
            <a
              href={`/api/integrations/start?provider=${provider.id}&siteId=${siteId}`}
              className="inline-flex items-center rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
            >
              Connect {provider.label}
            </a>
          ) : (
            <p className="text-xs text-zinc-400">Ask an admin to connect this source.</p>
          )}
        </div>
      ) : (
        <div className="mt-4 border-t border-zinc-100 pt-4">
          {connection?.externalUserEmail && (
            <p className="truncate text-xs text-zinc-500">
              Granted by {connection.externalUserEmail}
            </p>
          )}

          {chosen ? (
            <p className="mt-1.5 text-xs text-zinc-700">
              Tracking <span className="font-semibold">{connection?.externalAccountName}</span>
              <span className="mt-0.5 block text-zinc-400">Waiting for the first data sync.</span>
            </p>
          ) : canManage ? (
            <div className="mt-2">
              {accountOptions && accountOptions.options.length > 0 ? (
                <form
                  action={setIntegrationAccountAction}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input type="hidden" name="siteId" value={siteId} />
                  <input type="hidden" name="provider" value={provider.id} />
                  <label className="sr-only" htmlFor={`acct-${provider.id}`}>
                    Choose a {noun}
                  </label>
                  <select
                    id={`acct-${provider.id}`}
                    name="accountId"
                    required
                    defaultValue=""
                    className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-800"
                  >
                    <option value="" disabled>
                      Choose a {noun}…
                    </option>
                    {accountOptions.options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <p className="text-xs font-medium text-amber-700">
                  {accountOptions?.error
                    ? "Couldn’t load accounts — try reconnecting."
                    : `No ${noun} found for this login.`}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1.5 text-xs font-medium text-amber-700">
              Waiting for an admin to choose a {noun}.
            </p>
          )}

          {canManage && (
            <form action={disconnectIntegrationAction} className="mt-3">
              <input type="hidden" name="siteId" value={siteId} />
              <input type="hidden" name="provider" value={provider.id} />
              <button
                type="submit"
                className="text-xs font-semibold text-zinc-500 underline-offset-2 hover:text-red-600 hover:underline"
              >
                Disconnect
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
