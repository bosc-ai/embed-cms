import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { hashPassword, createSession } from "@/lib/auth";
import { exchangeGoogleLoginCode } from "@/lib/googleAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "g_login_state";

// GET /api/auth/google/callback — Google redirects here after consent.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const error = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state") ?? "";

  const [nonce, nextB64] = state.split(".");
  const store = await cookies();
  const expectedNonce = store.get(STATE_COOKIE)?.value;

  const login = new URL("/login", origin);
  if (error || !code || !nonce || nonce !== expectedNonce) {
    login.searchParams.set("error", "google");
    const res = NextResponse.redirect(login);
    res.cookies.delete(STATE_COOKIE);
    return res;
  }

  const next = nextB64 ? Buffer.from(nextB64, "base64url").toString("utf8") : "";
  const dest = new URL(next && next.startsWith("/") ? next : "/dashboard", origin);

  try {
    const { email, name } = await exchangeGoogleLoginCode(code);
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Google-only signup: give the row an unguessable password hash so
      // password login stays locked out until the account sets one.
      user = await prisma.user.create({
        data: { email, name, password: await hashPassword(randomBytes(32).toString("hex")) },
      });
    }
    if (user.status === "suspended") {
      login.searchParams.set("error", "suspended");
      const res = NextResponse.redirect(login);
      res.cookies.delete(STATE_COOKIE);
      return res;
    }
    await createSession(user.id);
  } catch {
    login.searchParams.set("error", "google");
    const res = NextResponse.redirect(login);
    res.cookies.delete(STATE_COOKIE);
    return res;
  }

  const res = NextResponse.redirect(dest);
  res.cookies.delete(STATE_COOKIE);
  return res;
}
