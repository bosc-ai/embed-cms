import { COLLECTIONS, siteConfig } from "./config";
import type { Post } from "./posts";

/** Site-wide SEO assets (spec §7.3): sitemap, robots, and per-collection feeds. */

function absUrl(p: string): string {
  if (!p) return siteConfig.siteUrl;
  if (/^https?:\/\//i.test(p)) return p;
  return siteConfig.siteUrl + (p.startsWith("/") ? p : "/" + p);
}

function escapeXml(s: string): string {
  return String(s ?? "").replace(/[<>&'"]/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!,
  );
}

function isoDate(date: string): string {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/** XML sitemap of every collection listing + published, indexable post. */
export function buildSitemap(published: Post[]): string {
  const urls: { loc: string; lastmod?: string }[] = [];
  for (const c of COLLECTIONS) urls.push({ loc: absUrl(`/${c.path}`) });
  for (const p of published) {
    if (p.frontmatter.noindex) continue; // excluded from the sitemap (spec §14.8)
    urls.push({ loc: absUrl(p.url), lastmod: isoDate(p.frontmatter.updated || p.frontmatter.date) });
  }
  const body = urls
    .map(
      (u) =>
        `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
}

export function buildRobots(): string {
  return `User-agent: *
Allow: /

Sitemap: ${absUrl("/sitemap.xml")}
`;
}

/** RSS 2.0 feed for one collection. */
export function buildFeed(
  collection: { path: string; title: string },
  posts: Post[],
): string {
  const feedUrl = absUrl(`/${collection.path}/feed.xml`);
  const items = posts
    .slice(0, 50)
    .map((p) => {
      const fm = p.frontmatter;
      return `    <item>
      <title>${escapeXml(fm.title)}</title>
      <link>${escapeXml(absUrl(p.url))}</link>
      <guid isPermaLink="true">${escapeXml(absUrl(p.url))}</guid>
      ${fm.description ? `<description>${escapeXml(fm.description)}</description>` : ""}
      <pubDate>${new Date(isoDate(fm.date)).toUTCString()}</pubDate>
      ${fm.author ? `<dc:creator>${escapeXml(fm.author)}</dc:creator>` : ""}
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${siteConfig.brandName} — ${collection.title}`)}</title>
    <link>${escapeXml(absUrl(`/${collection.path}`))}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(`${collection.title} from ${siteConfig.brandName}`)}</description>
${items}
  </channel>
</rss>`;
}
