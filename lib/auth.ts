import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./db";

const COOKIE_NAME = "session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(s);
}

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

/**
 * Create a session cookie. When `impersonatorId` is set, the session acts AS
 * `userId` but remembers the real super-admin so they can exit impersonation.
 */
export async function createSession(userId: string, impersonatorId?: string) {
  const builder = new SignJWT(
    impersonatorId ? { sub: userId, imp: impersonatorId } : { sub: userId }
  )
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d");

  const token = await builder.sign(secret());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export type Session = { userId: string; impersonatorId?: string };

// All three are wrapped in React cache() so that the many components/actions
// that resolve the current user within a single request (dashboard layout +
// page + banner + guards) share ONE database round-trip instead of each
// issuing its own — a big latency win when the DB is remote.
export const getSession = cache(async (): Promise<Session | null> => {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub || typeof payload.sub !== "string") return null;
    const imp = typeof payload.imp === "string" ? payload.imp : undefined;
    return { userId: payload.sub, impersonatorId: imp };
  } catch {
    return null;
  }
});

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return null;
  // Suspended accounts are locked out entirely — the one exception is a super
  // admin impersonating the account (so they can inspect/repair it).
  if (user.status === "suspended" && !session.impersonatorId) return null;
  return user;
});

/** The real super-admin behind an impersonated session, if any. */
export const getImpersonator = cache(async () => {
  const session = await getSession();
  if (!session?.impersonatorId) return null;
  const admin = await prisma.user.findUnique({
    where: { id: session.impersonatorId },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!admin || admin.role !== "superadmin") return null;
  return admin;
});

/** Use in server components / actions that require auth. Redirects if absent. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Require a super-admin. Redirects to /login if not signed in, /dashboard if not admin. */
export async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "superadmin") redirect("/dashboard");
  return user;
}
