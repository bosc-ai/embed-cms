import { getSiteByKey, listPublished, blogUrls } from "@/lib/blog";
import { escapeXml } from "@/lib/content";
import { originFromHeaders } from "@/lib/reqUrl";

export const revalidate = 300;

// GET /sites/:key/blog/sitemap.xml — clean, main-domain post URLs for crawlers.
// Customers can proxy /blog/sitemap.xml to this and submit it to Search Console.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;
  const site = await getSiteByKey(key);
  if (!site) return new Response("Not found", { status: 404 });

  const origin = await originFromHeaders();
  const urls = blogUrls({ blogBaseUrl: site.blogBaseUrl, key, fallbackOrigin: origin });
  const posts = await listPublished(site.id);

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `  <url><loc>${escapeXml(urls.indexUrl)}</loc></url>\n` +
    posts
      .map(
        (p) =>
          `  <url><loc>${escapeXml(urls.canonicalFor(p.slug))}</loc>${
            p.publishedAt
              ? `<lastmod>${new Date(p.publishedAt).toISOString()}</lastmod>`
              : ""
          }</url>`
      )
      .join("\n") +
    `\n</urlset>`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
