import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Never cached — every hit must actually touch the database so it doubles as a
// keep-warm ping for Neon (which auto-suspends when idle and is slow to wake).
export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { ok: true, db: "up", ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, db: "down", ms: Date.now() - started, error: String(err) },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
