import { NextResponse } from "next/server";
import { getAccount } from "@/lib/account";
import { verifyState, exchangeGoogleCode } from "@/lib/integrations/oauth";
import { getOwnedSite, upsertIntegration } from "@/lib/integrations/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/integrations/google/callback — Google redirects here after consent.
// Verifies state, exchanges the code, and stores the (encrypted) tokens.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const error = searchParams.get("error");
  const code = searchParams.get("code");
  const stateToken = searchParams.get("state");

  const state = stateToken ? await verifyState(stateToken) : null;
  if (!state || state.family !== "google") {
    return NextResponse.redirect(new URL("/dashboard", origin));
  }

  const insights = new URL(
    `/dashboard/sites/${state.siteId}/insights`,
    origin,
  );

  if (error || !code) {
    insights.searchParams.set("error", error || "cancelled");
    return NextResponse.redirect(insights);
  }

  const account = await getAccount();
  if (!account) return NextResponse.redirect(new URL("/login", origin));
  const site = await getOwnedSite(state.siteId, account.ownerId);
  if (!site) return NextResponse.redirect(new URL("/dashboard", origin));

  try {
    const tokens = await exchangeGoogleCode(code);
    await upsertIntegration({ siteId: state.siteId, provider: state.provider, tokens });
    insights.searchParams.set("connected", state.provider);
  } catch {
    insights.searchParams.set("error", "connect_failed");
  }
  return NextResponse.redirect(insights);
}
