import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

/**
 * Auth (spec §6.1): username + password, stateless HMAC-signed cookies (no
 * session store), salted password hashes from an env config. jose HS256 gives
 * us a signed, expiring token with constant-time verification for free.
 */

const COOKIE = "publish_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

// DECISION: a real bcrypt hash of a throwaway value, computed once. We always
// run a compare against SOME valid hash — even for unknown usernames — so login
// timing doesn't reveal whether a username exists.
const DUMMY_HASH = bcrypt.hashSync("unused-placeholder-value", 10);

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET must be set to 32+ characters (see SETUP.md).");
  }
  return new TextEncoder().encode(s);
}

type UserMap = Record<string, string>; // username -> bcrypt hash

const BCRYPT_RE = /^\$2[aby]?\$/;

/**
 * Normalize a stored hash to a raw bcrypt string.
 *
 * DECISION: bcrypt hashes contain "$", which local .env loaders (dotenv-expand)
 * treat as variable interpolation and corrupt. So the hash CLI emits a
 * base64-encoded hash, which is expansion-safe everywhere. We still accept a raw
 * bcrypt hash — that's what you get when setting env vars directly on Vercel,
 * where no expansion happens.
 */
function decodeHash(value: string): string {
  if (BCRYPT_RE.test(value)) return value;
  try {
    const decoded = Buffer.from(value, "base64").toString("utf8");
    if (BCRYPT_RE.test(decoded)) return decoded;
  } catch {
    /* fall through */
  }
  return value;
}

export function getUsers(): UserMap {
  const raw = process.env.ADMIN_USERS;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: UserMap = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string" && v) out[k] = decodeHash(v);
      }
      return out;
    }
  } catch {
    // Malformed ADMIN_USERS — treat as "no users" rather than crashing login.
  }
  return {};
}

/** Constant-ish time credential check. Returns the username on success. */
export async function verifyCredentials(username: string, password: string): Promise<boolean> {
  const users = getUsers();
  const known = Object.prototype.hasOwnProperty.call(users, username);
  const hash = known ? users[username] : DUMMY_HASH;
  const matches = await bcrypt.compare(password, hash).catch(() => false);
  return known && matches;
}

export async function createSession(username: string): Promise<void> {
  const token = await new SignJWT({ u: username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/** Returns the signed-in username, or null. Verification is constant-time (jose). */
export async function getSessionUser(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.u === "string" ? payload.u : null;
  } catch {
    return null;
  }
}

/** Use in server components / layouts that require auth. Redirects to /login. */
export async function requireUser(): Promise<string> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
