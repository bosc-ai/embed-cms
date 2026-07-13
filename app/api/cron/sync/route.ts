import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { syncSite } from "@/lib/integrations/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// GET /api/cron/sync — pulls fresh data for every site with a configured
// connection. Meant for a daily Vercel Cron. Protected by CRON_SECRET (Vercel
// cron requests are allowed via the x-vercel-cron header).
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const isVercelCron = request.headers.get("x-vercel-cron") !== null;
  if (
    process.env.CRON_SECRET &&
    auth !== `Bearer ${process.env.CRON_SECRET}` &&
    !isVercelCron
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await prisma.integration.findMany({
    where: { status: "connected", externalAccountId: { not: null } },
    select: { siteId: true },
    distinct: ["siteId"],
  });

  const summary: { siteId: string; results: Awaited<ReturnType<typeof syncSite>> }[] = [];
  for (const { siteId } of rows) {
    summary.push({ siteId, results: await syncSite(siteId) });
  }

  return NextResponse.json({ sites: summary.length, summary });
}
