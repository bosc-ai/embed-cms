import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/auth/me → { username } or 401
export async function GET() {
  const username = await getSessionUser();
  if (!username) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({ username });
}
