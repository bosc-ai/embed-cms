import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { googleLoginAuthorizeUrl } from "@/lib/googleAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "g_login_state";

// GET /api/auth/google?next=/dashboard — starts the "Sign in with Google" flow.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const next = searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "";

  const nonce = randomBytes(16).toString("hex");
  const state = `${nonce}.${Buffer.from(safeNext).toString("base64url")}`;

  const res = NextResponse.redirect(googleLoginAuthorizeUrl(state));
  res.cookies.set(STATE_COOKIE, nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return res;
}
