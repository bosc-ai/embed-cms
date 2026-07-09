import { prisma } from "@/lib/db";
import { corsJson, corsPreflight } from "@/lib/cors";
import { tagsToArray } from "@/lib/content";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsPreflight();
}

// GET /api/v1/meta?site=pub_xxx
// Lightweight facets for the embed UI: which content types exist and which tags
// are in use (with counts), so filter chips reflect the whole library without
// the client fetching every post.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const publicKey = searchParams.get("site");
  if (!publicKey) {
    return corsJson({ error: "Missing 'site' parameter" }, { status: 400 });
  }

  const site = await prisma.site.findUnique({
    where: { publicKey },
    select: { name: true, themeColor: true, logoUrl: true },
  });
  if (!site) {
    return corsJson({ error: "Site not found" }, { status: 404 });
  }

  const posts = await prisma.post.findMany({
    where: {
      site: { publicKey },
      status: "published",
      publishedAt: { lte: new Date() },
    },
    select: { type: true, tags: true },
  });

  const typeCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  for (const p of posts) {
    typeCounts.set(p.type, (typeCounts.get(p.type) ?? 0) + 1);
    for (const t of tagsToArray(p.tags)) {
      const key = t.toLowerCase();
      tagCounts.set(key, (tagCounts.get(key) ?? 0) + 1);
    }
  }

  const types = [...typeCounts.entries()]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);
  const tags = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  return corsJson(
    {
      site: { name: site.name, themeColor: site.themeColor, logo: site.logoUrl },
      total: posts.length,
      types,
      tags,
    },
    { cache: true }
  );
}
