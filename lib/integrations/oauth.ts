import "server-only";
import { SignJWT, jwtVerify } from "jose";
import {
  OAUTH_ENDPOINTS,
  PROVIDERS,
  redirectUri,
  type ProviderFamily,
  type ProviderId,
} from "./providers";

// OAuth engine for the direct + per-client-connect model. Signs the CSRF state,
// builds each provider's consent URL, and exchanges the returned code for
// tokens. Google and Meta share this module but differ in token handling
// (Google issues refresh tokens; Meta issues a long-lived token to re-exchange).

function secret(): Uint8Array {
  const s = process.env.INTEGRATIONS_SECRET || process.env.AUTH_SECRET;
  if (!s) throw new Error("INTEGRATIONS_SECRET or AUTH_SECRET must be set");
  return new TextEncoder().encode(s);
}

export type OAuthState = {
  siteId: string;
  provider: ProviderId;
  family: ProviderFamily;
};

// A signed, 10-minute state token. Signing makes it unforgeable; the callback
// additionally verifies the current session owns the siteId inside it.
export async function signState(state: OAuthState): Promise<string> {
  return new SignJWT({ ...state })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(secret());
}

export async function verifyState(token: string): Promise<OAuthState | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    const { siteId, provider, family } = payload as Record<string, unknown>;
    if (
      typeof siteId === "string" &&
      typeof provider === "string" &&
      typeof family === "string"
    ) {
      return {
        siteId,
        provider: provider as ProviderId,
        family: family as ProviderFamily,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function googleClient() {
  const id = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const sec = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (!id || !sec) {
    throw new Error("GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET not configured");
  }
  return { id, sec };
}

function metaClient() {
  const id = process.env.META_APP_ID;
  const sec = process.env.META_APP_SECRET;
  if (!id || !sec) {
    throw new Error("META_APP_ID / META_APP_SECRET not configured");
  }
  return { id, sec };
}

// Build the provider's consent URL for a signed state.
export function authorizeUrl(provider: ProviderId, state: string): string {
  const def = PROVIDERS[provider];
  const ep = OAUTH_ENDPOINTS[def.family];
  const url = new URL(ep.authorizeUrl);
  const scope = def.scopes.join(" ");

  if (def.family === "google") {
    const { id } = googleClient();
    url.searchParams.set("client_id", id);
    url.searchParams.set("redirect_uri", redirectUri("google"));
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", scope);
    url.searchParams.set("state", state);
    url.searchParams.set("access_type", "offline"); // request a refresh token
    url.searchParams.set("prompt", "consent"); // force refresh-token issuance
    url.searchParams.set("include_granted_scopes", "true"); // incremental auth
  } else {
    const { id } = metaClient();
    url.searchParams.set("client_id", id);
    url.searchParams.set("redirect_uri", redirectUri("meta"));
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", scope);
    url.searchParams.set("state", state);
  }
  return url.toString();
}

export type TokenSet = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  scope: string | null;
  email: string | null;
};

// Decode (not verify) the email from a Google id_token — it arrives from the
// token endpoint over TLS, so it is trustworthy for display purposes.
function emailFromIdToken(idToken?: string): string | null {
  if (!idToken) return null;
  try {
    const part = idToken.split(".")[1];
    if (!part) return null;
    const json = Buffer.from(part, "base64url").toString("utf8");
    const obj = JSON.parse(json) as { email?: string };
    return obj.email ?? null;
  } catch {
    return null;
  }
}

export async function exchangeGoogleCode(code: string): Promise<TokenSet> {
  const { id, sec } = googleClient();
  const res = await fetch(OAUTH_ENDPOINTS.google.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: id,
      client_secret: sec,
      redirect_uri: redirectUri("google"),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    throw new Error(`Google token exchange failed (${res.status})`);
  }
  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    id_token?: string;
  };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresAt: data.expires_in
      ? new Date(Date.now() + data.expires_in * 1000)
      : null,
    scope: data.scope ?? null,
    email: emailFromIdToken(data.id_token),
  };
}

export async function exchangeMetaCode(code: string): Promise<TokenSet> {
  const { id, sec } = metaClient();

  // 1) code -> short-lived token
  const shortRes = await fetch(
    `${OAUTH_ENDPOINTS.meta.tokenUrl}?` +
      new URLSearchParams({
        client_id: id,
        client_secret: sec,
        redirect_uri: redirectUri("meta"),
        code,
      }).toString(),
  );
  if (!shortRes.ok) {
    throw new Error(`Meta token exchange failed (${shortRes.status})`);
  }
  const short = (await shortRes.json()) as { access_token: string };

  // 2) short-lived -> long-lived (~60 day) token
  const longRes = await fetch(
    `${OAUTH_ENDPOINTS.meta.tokenUrl}?` +
      new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: id,
        client_secret: sec,
        fb_exchange_token: short.access_token,
      }).toString(),
  );
  const long = longRes.ok
    ? ((await longRes.json()) as { access_token: string; expires_in?: number })
    : { access_token: short.access_token, expires_in: undefined };

  return {
    accessToken: long.access_token,
    refreshToken: null, // Meta has no refresh token; re-exchange before expiry
    expiresAt: long.expires_in
      ? new Date(Date.now() + long.expires_in * 1000)
      : null,
    scope: PROVIDERS.meta_ads.scopes.join(" "),
    email: null,
  };
}
