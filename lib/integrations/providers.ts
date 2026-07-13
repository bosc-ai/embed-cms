// The five marketing data sources the Insights area connects to, plus the OAuth
// contract for each. This module holds only public constants (endpoints, scopes,
// labels) — no secrets — so it is safe to import from client components too.
//
// Design notes for the direct + per-client-OAuth model we chose:
//   • The four Google sources share ONE Google Cloud OAuth client. The client
//     connects Google once per source and we request scopes incrementally.
//   • Google Ads ALSO needs a single developer token from your own MCC account
//     (GOOGLE_ADS_DEVELOPER_TOKEN) that the app uses for every client — the
//     per-client OAuth token only authorizes access to *their* Ads customer.
//   • Meta is a separate app; the client grants ads_read on their ad account via
//     Facebook Login for Business.

export const PROVIDER_IDS = [
  "google_analytics",
  "google_search_console",
  "google_business",
  "google_ads",
  "meta_ads",
] as const;

export type ProviderId = (typeof PROVIDER_IDS)[number];
export type ProviderFamily = "google" | "meta";

export interface ProviderDef {
  id: ProviderId;
  family: ProviderFamily;
  label: string;
  blurb: string;
  scopes: string[]; // OAuth scopes requested when connecting this source
  phase: 1 | 2 | 3; // which build phase turns it on
}

export const PROVIDERS: Record<ProviderId, ProviderDef> = {
  google_analytics: {
    id: "google_analytics",
    family: "google",
    label: "Google Analytics",
    blurb: "Traffic, sessions, top pages and sources for the site.",
    scopes: ["https://www.googleapis.com/auth/analytics.readonly"],
    phase: 1,
  },
  google_search_console: {
    id: "google_search_console",
    family: "google",
    label: "Search Console",
    blurb: "Which queries rank, their position, clicks and impressions.",
    scopes: ["https://www.googleapis.com/auth/webmasters.readonly"],
    phase: 1,
  },
  google_ads: {
    id: "google_ads",
    family: "google",
    label: "Google Ads",
    blurb: "Spend, clicks, conversions and ROAS by campaign and keyword.",
    scopes: ["https://www.googleapis.com/auth/adwords"],
    phase: 2,
  },
  meta_ads: {
    id: "meta_ads",
    family: "meta",
    label: "Meta Ads",
    blurb: "Spend, reach, results and ROAS across Facebook and Instagram.",
    scopes: ["ads_read"],
    phase: 2,
  },
  google_business: {
    id: "google_business",
    family: "google",
    label: "Business Profile",
    blurb: "Profile views, calls, directions and search keywords.",
    scopes: ["https://www.googleapis.com/auth/business.manage"],
    phase: 3,
  },
};

// OAuth endpoints per family. authorizeUrl/tokenUrl are the same for every
// Google source because they share one OAuth client.
export const OAUTH_ENDPOINTS: Record<
  ProviderFamily,
  { authorizeUrl: string; tokenUrl: string }
> = {
  google: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
  },
  meta: {
    authorizeUrl: "https://www.facebook.com/v21.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
  },
};

// The redirect URI you must register in each provider's console. APP_URL is the
// public origin of THIS app (e.g. https://app.yourdomain.com).
export function redirectUri(family: ProviderFamily): string {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
  return `${base}/api/integrations/${family}/callback`;
}

export function isProviderId(v: string): v is ProviderId {
  return (PROVIDER_IDS as readonly string[]).includes(v);
}

export function providersForPhase(maxPhase: 1 | 2 | 3): ProviderDef[] {
  return PROVIDER_IDS.map((id) => PROVIDERS[id]).filter(
    (p) => p.phase <= maxPhase,
  );
}
