import { NextResponse } from "next/server";
import { getAccount, accountCan } from "@/lib/account";
import { getOwnedSite } from "@/lib/integrations/store";
import { isProviderId } from "@/lib/integrations/providers";
import { loadAccountOptions } from "@/lib/integrations/google";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/sites/:siteId/insights/accounts?provider=... — the GA4 properties /
// GSC sites the connected login can pick from. Split out because it hits the
// live Google API and is only needed on the Connections tab.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ siteId: string }> },
) {
  const account = await getAccount();
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!accountCan(account, "manage_analytics")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { siteId } = await params;
  const provider = new URL(request.url).searchParams.get("provider") ?? "";
  if (!isProviderId(provider)) {
    return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  }

  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = await loadAccountOptions(siteId, provider);
  return NextResponse.json(result);
}
