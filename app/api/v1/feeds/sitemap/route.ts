import { prisma } from "@/lib/db";
import { escapeXml, postPublicUrl } from "@/lib/content";

export const dynamic = "force-dynamic";

// GET /api/v1/feeds/sitemap?site=pub_xxx  → XML sitemap of published post URLs.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const publicKey = searchParams.get("site");
  if (!publicKey) {
    return new Response("Missing 'site' parameter", { status: 400 });
  }

  const site = await prisma.site.findUnique({ where: { publicKey } });
  if (!site) return new Response("Site not found", { status: 404 });
  if (!site.domain) {
    return new Response(
      "Set your site's domain in the dashboard to enable the sitemap.",
      { status: 400 }
    );
  }

  const posts = await prisma.post.findMany({
    where: { siteId: site.id, status: "published", publishedAt: { lte: new Date() } },
    orderBy: { publishedAt: "desc" },
    select: { slug: true, updatedAt: true },
  });

  const urls = posts
    .map((p) => {
      const loc = postPublicUrl(site.domain, site.contentPath, p.slug);
      if (!loc) return "";
      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${p.updatedAt.toISOString()}</lastmod>
  </url>`;
    })
    .filter(Boolean)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
