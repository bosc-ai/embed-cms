import "server-only";

// Google "Sign in with Google" — separate from lib/integrations/oauth.ts,
// which handles per-site analytics connections (different redirect URI,
// different scopes, tokens stored per-site). This one just proves identity.

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

export function googleLoginRedirectUri(): string {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}/api/auth/google/callback`;
}

function client() {
  const id = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const secret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (!id || !secret) throw new Error("GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET not configured");
  return { id, secret };
}

export function googleLoginAuthorizeUrl(state: string): string {
  const { id } = client();
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("client_id", id);
  url.searchParams.set("redirect_uri", googleLoginRedirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  return url.toString();
}

export type GoogleIdentity = { email: string; name: string | null };

/** Exchange the auth code for an id_token and decode the verified identity out of it. */
export async function exchangeGoogleLoginCode(code: string): Promise<GoogleIdentity> {
  const { id, secret } = client();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: id,
      client_secret: secret,
      redirect_uri: googleLoginRedirectUri(),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  const data = (await res.json()) as { id_token?: string };
  const part = data.id_token?.split(".")[1];
  if (!part) throw new Error("Google response missing id_token");
  const claims = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  if (!claims.email || !claims.email_verified) throw new Error("Google email not verified");
  return { email: claims.email.toLowerCase(), name: claims.name ?? null };
}
