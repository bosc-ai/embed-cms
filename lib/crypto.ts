import "server-only";
import crypto from "node:crypto";

// AES-256-GCM token vault for third-party OAuth tokens.
//
// Every Google / Meta access + refresh token is encrypted with this before it
// touches the database (Integration.accessToken / refreshToken). The key is
// derived from INTEGRATIONS_SECRET (falling back to AUTH_SECRET) so the key is
// never stored next to the ciphertext. Node runtime only — not edge-safe.

const ALGO = "aes-256-gcm";

function key(): Buffer {
  const secret = process.env.INTEGRATIONS_SECRET || process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "INTEGRATIONS_SECRET (or AUTH_SECRET) must be set to encrypt integration tokens",
    );
  }
  // Stable 32-byte key from the secret (SHA-256 digest).
  return crypto.createHash("sha256").update(secret).digest();
}

// Returns "v1.<iv>.<tag>.<ciphertext>", each part base64url. The version prefix
// lets us rotate the scheme later without ambiguity.
export function encryptToken(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptToken(blob: string): string {
  const [version, ivB64, tagB64, dataB64] = blob.split(".");
  if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed encrypted token");
  }
  const decipher = crypto.createDecipheriv(
    ALGO,
    key(),
    Buffer.from(ivB64, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return plain.toString("utf8");
}

// Tokens on Integration are nullable — these skip null/empty transparently.
export function encryptMaybe(plain: string | null | undefined): string | null {
  return plain ? encryptToken(plain) : null;
}
export function decryptMaybe(blob: string | null | undefined): string | null {
  return blob ? decryptToken(blob) : null;
}
