import { NextResponse } from "next/server";
import { getAccount, accountCan } from "@/lib/account";
import { isProviderId, PROVIDERS } from "@/lib/integrations/providers";
import { signState, authorizeUrl } from "@/lib/integrations/oauth";
import { getOwnedSite } from "@/lib/integrations/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/integrations/start?provider=google_analytics&siteId=... — kicks off
// the OAuth consent flow: validates access, signs a state token, and redirects
// the client to the provider's consent screen.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const provider = searchParams.get("provider") || "";
  const siteId = searchParams.get("siteId") || "";

  const account = await getAccount();
  if (!account) return NextResponse.redirect(new URL("/login", origin));

  if (!isProviderId(provider) || !siteId) {
    return NextResponse.json({ error: "Invalid provider or site" }, { status: 400 });
  }

  const insights = new URL(`/dashboard/sites/${siteId}/insights`, origin);

  if (!accountCan(account, "manage_analytics")) {
    insights.searchParams.set("error", "forbidden");
    return NextResponse.redirect(insights);
  }

  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  try {
    const family = PROVIDERS[provider].family;
    const state = await signState({ siteId, provider, family });
    return NextResponse.redirect(authorizeUrl(provider, state));
  } catch {
    // Most likely the provider's client id/secret isn't configured yet.
    insights.searchParams.set("error", "not_configured");
    return NextResponse.redirect(insights);
  }
}
