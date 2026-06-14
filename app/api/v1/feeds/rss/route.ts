import { prisma } from "@/lib/db";
import { escapeXml, postPublicUrl } from "@/lib/content";

export const dynamic = "force-dynamic";

// GET /api/v1/feeds/rss?site=pub_xxx  → RSS 2.0 feed of published posts.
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
      "Set your site's domain in the dashboard to enable the RSS feed.",
      { status: 400 }
    );
  }

  const posts = await prisma.post.findMany({
    where: { siteId: site.id, status: "published", publishedAt: { lte: new Date() } },
    orderBy: { publishedAt: "desc" },
    take: 50,
  });

  const homepage = `https://${site.domain.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  const items = posts
    .map((p) => {
      const link = postPublicUrl(site.domain, site.contentPath, p.slug) ?? homepage;
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${escapeXml(p.id)}</guid>
      <description>${escapeXml(p.excerpt ?? "")}</description>
      <pubDate>${(p.publishedAt ?? p.createdAt).toUTCString()}</pubDate>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(site.name)}</title>
    <link>${escapeXml(homepage)}</link>
    <description>${escapeXml(site.name)} — latest posts</description>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
