import { requireUser } from "@/lib/auth";
import { buildSiteExport } from "@/lib/export";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/sites/:siteId/export — downloads a self-contained static-site ZIP of
// the site's published posts. Auth-gated and ownership-checked.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ siteId: string }> }
) {
  const user = await requireUser();
  const { siteId } = await params;

  const result = await buildSiteExport(siteId, user.id);
  if (!result) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
