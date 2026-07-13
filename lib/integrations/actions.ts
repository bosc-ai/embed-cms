"use server";
import { revalidatePath } from "next/cache";
import { requireAccount, accountCan } from "@/lib/account";
import { prisma } from "@/lib/db";
import { isProviderId } from "./providers";
import { getOwnedSite, disconnectIntegration, getIntegrationRow } from "./store";
import { getGoogleAccessToken, listAccountsForProvider } from "./google";
import { syncSite } from "./sync";

// Disconnect a source from a site. Ownership + capability checked server-side.
export async function disconnectIntegrationAction(formData: FormData) {
  const siteId = String(formData.get("siteId") || "");
  const provider = String(formData.get("provider") || "");
  if (!siteId || !isProviderId(provider)) return;

  const account = await requireAccount();
  if (!accountCan(account, "manage_analytics")) return;

  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) return;

  await disconnectIntegration(siteId, provider);
  revalidatePath(`/dashboard/sites/${siteId}/insights`);
}

// Map a connected source to a specific external account (GA4 property / GSC
// site). We re-list the user's accounts to validate the choice really belongs
// to them and to capture its display name.
export async function setIntegrationAccountAction(formData: FormData) {
  const siteId = String(formData.get("siteId") || "");
  const provider = String(formData.get("provider") || "");
  const accountId = String(formData.get("accountId") || "");
  if (!siteId || !isProviderId(provider) || !accountId) return;

  const account = await requireAccount();
  if (!accountCan(account, "manage_analytics")) return;

  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) return;

  const row = await getIntegrationRow(siteId, provider);
  if (!row) return;

  const token = await getGoogleAccessToken(row.id);
  const options = await listAccountsForProvider(provider, token);
  const chosen = options.find((o) => o.id === accountId);
  if (!chosen) return;

  await prisma.integration.update({
    where: { id: row.id },
    data: { externalAccountId: chosen.id, externalAccountName: chosen.name },
  });
  revalidatePath(`/dashboard/sites/${siteId}/insights`);
}

// Pull fresh data for every configured source on the site (manual "Sync now").
export async function syncSiteAction(formData: FormData) {
  const siteId = String(formData.get("siteId") || "");
  if (!siteId) return;

  const account = await requireAccount();
  if (!accountCan(account, "manage_analytics")) return;

  const site = await getOwnedSite(siteId, account.ownerId);
  if (!site) return;

  await syncSite(siteId);
  revalidatePath(`/dashboard/sites/${siteId}/insights`);
}
