import "server-only";
import { prisma } from "@/lib/db";
import { encryptMaybe } from "@/lib/crypto";
import type { TokenSet } from "./oauth";
import type { ProviderId } from "./providers";

// Persistence for integrations. Tokens are encrypted on the way in; the UI-facing
// reads never expose them. Every call is scoped by the workspace owner so one
// tenant can't touch another's connections.

/** The site if it belongs to this workspace owner, else null. */
export async function getOwnedSite(siteId: string, ownerId: string) {
  return prisma.site.findFirst({ where: { id: siteId, userId: ownerId } });
}

/** Raw integration row (includes encrypted tokens) — server-internal use only. */
export async function getIntegrationRow(siteId: string, provider: ProviderId) {
  return prisma.integration.findUnique({
    where: { siteId_provider: { siteId, provider } },
  });
}

export async function upsertIntegration(params: {
  siteId: string;
  provider: ProviderId;
  tokens: TokenSet;
}) {
  const { siteId, provider, tokens } = params;
  const encRefresh = encryptMaybe(tokens.refreshToken);

  const common = {
    status: "connected",
    scopes: tokens.scope ?? "",
    externalUserEmail: tokens.email,
    lastError: null as string | null,
    accessToken: encryptMaybe(tokens.accessToken),
    expiresAt: tokens.expiresAt,
  };

  return prisma.integration.upsert({
    where: { siteId_provider: { siteId, provider } },
    create: { siteId, provider, ...common, refreshToken: encRefresh },
    update: {
      ...common,
      // Keep the stored refresh token if the provider didn't return a new one
      // (Google only re-sends it when prompted for consent).
      ...(encRefresh ? { refreshToken: encRefresh } : {}),
    },
  });
}

export type ConnectionView = {
  provider: ProviderId;
  status: string;
  externalAccountId: string | null;
  externalAccountName: string | null;
  externalUserEmail: string | null;
  expiresAt: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
};

/** UI-safe list of a site's connections — never includes tokens. */
export async function listConnections(siteId: string): Promise<ConnectionView[]> {
  const rows = await prisma.integration.findMany({
    where: { siteId },
    orderBy: { provider: "asc" },
  });
  return rows.map((r) => ({
    provider: r.provider as ProviderId,
    status: r.status,
    externalAccountId: r.externalAccountId,
    externalAccountName: r.externalAccountName,
    externalUserEmail: r.externalUserEmail,
    expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
    lastSyncedAt: r.lastSyncedAt ? r.lastSyncedAt.toISOString() : null,
    lastError: r.lastError,
  }));
}

export async function disconnectIntegration(siteId: string, provider: ProviderId) {
  await prisma.integration.deleteMany({ where: { siteId, provider } });
}
