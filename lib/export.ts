import "server-only";
import { createHash } from "crypto";
import JSZip from "jszip";
import { prisma } from "./db";
import { renderMarkdown } from "./markdown";
import {
  parseFaqs,
  readingTimeMinutes,
  tagsToArray,
  escapeXml,
  postPublicUrl,
} from "./content";

const TYPE_LABELS: Record<string, string> = {
  blog: "Blog",
  article: "Article",
  "case-study": "Case study",
  "help-center": "Help center",
  resource: "Resource",
};

type ExportPost = {
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  content: string;
  type: string;
  status: string;
  tags: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  faqs: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Build a fully self-contained static website of a site's published posts.
 * The customer can host the resulting folder on their own domain forever —
 * it has zero dependency on EmbedCMS once exported. This is what makes the
 * content truly *theirs*: if they remove the CMS, the posts remain.
 */
export async function buildSiteExport(
  siteId: string,
  ownerId: string
): Promise<{ filename: string; buffer: Buffer } | null> {
  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: ownerId },
    include: {
      user: { select: { name: true } },
      posts: { orderBy: { publishedAt: "desc" } },
    },
  });
  if (!site) return null;

  const author = site.user?.name || "Team";
  const accent = site.themeColor || "#22a45d";
  const published = site.posts.filter(
    (p) =>
      p.status === "published" &&
      p.publishedAt &&
      p.publishedAt.getTime() <= Date.now()
  );

  const zip = new JSZip();
  const imagesDir = zip.folder("images")!;
  const postsDir = zip.folder("posts")!;

  // ---- Download & bundle images so the export is fully offline ----------
  // Map original URL -> filename inside images/.
  const imageMap = new Map<string, string>();
  const urls = new Set<string>();
  for (const p of published) {
    if (p.coverImage) urls.add(p.coverImage);
    for (const u of extractImageUrls(p.content)) urls.add(u);
  }
  for (const url of urls) {
    if (url.startsWith("data:")) continue;
    const fetched = await tryFetchImage(url);
    if (fetched) {
      imagesDir.file(fetched.name, fetched.data);
      imageMap.set(url, fetched.name);
    }
  }

  // ---- Per-post pages (HTML + Markdown source) --------------------------
  for (const p of published) {
    const html = renderMarkdown(p.content);
    const localizedHtml = rewriteImages(html, imageMap, "../images/");
    const cover = p.coverImage
      ? imageMap.has(p.coverImage)
        ? "../images/" + imageMap.get(p.coverImage)
        : p.coverImage
      : null;

    postsDir.file(`${p.slug}.html`, postPage(p, localizedHtml, cover, author, accent, site.name));
    postsDir.file(`${p.slug}.md`, markdownSource(p, author));
  }

  // ---- Index page -------------------------------------------------------
  zip.file("index.html", indexPage(site.name, published, imageMap, accent, author));

  // ---- Feeds & data dump ------------------------------------------------
  zip.file("feed.xml", rssFeed(site.name, site.domain, site.contentPath, published, author));
  zip.file("sitemap.xml", sitemapXml(site.domain, site.contentPath, published));
  zip.file(
    "data.json",
    JSON.stringify(
      {
        site: {
          name: site.name,
          domain: site.domain,
          contentPath: site.contentPath,
          themeColor: site.themeColor,
        },
        exportedAt: new Date().toISOString(),
        posts: site.posts.map((p) => ({
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          coverImage: p.coverImage,
          content: p.content,
          type: p.type,
          status: p.status,
          tags: tagsToArray(p.tags),
          metaTitle: p.metaTitle,
          metaDescription: p.metaDescription,
          faqs: parseFaqs(p.faqs),
          publishedAt: p.publishedAt,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        })),
      },
      null,
      2
    )
  );

  zip.file("README.txt", readme(site.name, published.length));

  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  const safeName = (site.name || "site").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return { filename: `${safeName || "site"}-export.zip`, buffer };
}

/* --------------------------- HTML templates ------------------------------ */

const BASE_CSS = `
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;line-height:1.65;background:#fff}
.wrap{max-width:760px;margin:0 auto;padding:0 24px}
.site-head{border-bottom:1px solid #e2e8f0;padding:28px 0;margin-bottom:8px}
.site-head a{color:inherit;text-decoration:none;font-weight:800;font-size:20px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:24px;padding:32px 0}
.card{display:flex;flex-direction:column;text-decoration:none;color:inherit;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#fff;transition:box-shadow .15s,transform .15s}
.card:hover{box-shadow:0 8px 24px rgba(15,23,42,.08);transform:translateY(-2px)}
.card-img{height:160px;background-size:cover;background-position:center;background:#f1f5f9}
.card-body{padding:18px;display:flex;flex-direction:column;gap:8px}
.tag{align-self:flex-start;font-size:12px;font-weight:600;color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,#fff);padding:2px 10px;border-radius:999px}
.card-title{font-size:18px;font-weight:700;margin:0;line-height:1.3}
.card-excerpt{margin:0;font-size:14px;color:#475569}
.meta{color:#94a3b8;font-size:13px}
.back{display:inline-block;margin:28px 0 0;color:#64748b;text-decoration:none;font-size:14px}
.article{padding:24px 0 64px}
.title{font-size:34px;font-weight:800;line-height:1.15;margin:14px 0 8px}
.cover{width:100%;border-radius:16px;margin:20px 0}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.chip{font-size:12px;color:#475569;background:#f1f5f9;border-radius:999px;padding:2px 10px}
.content{font-size:17px}
.content h1,.content h2,.content h3{font-weight:700;line-height:1.25;margin:1.4em 0 .5em}
.content h1{font-size:1.6em}.content h2{font-size:1.35em}.content h3{font-size:1.15em}
.content p,.content ul,.content ol,.content blockquote,.content pre{margin:.85em 0}
.content ul{list-style:disc;padding-left:1.4em}.content ol{list-style:decimal;padding-left:1.4em}
.content a{color:var(--accent)}
.content img{max-width:100%;border-radius:8px}
.content blockquote{border-left:3px solid #cbd5e1;padding-left:1rem;color:#475569}
.content pre{background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:8px;overflow-x:auto;font-size:.9em}
.content :not(pre)>code{background:#e2e8f0;padding:.1em .35em;border-radius:4px;font-size:.9em}
.faqs{margin-top:36px;border-top:1px solid #e2e8f0;padding-top:24px}
.faqs h2{font-size:22px;margin:0 0 14px}
.faq{border:1px solid #e2e8f0;border-radius:12px;background:#fff;margin:10px 0;overflow:hidden}
.faq summary{cursor:pointer;font-weight:700;padding:14px 16px;list-style:none}
.faq summary::-webkit-details-marker{display:none}
.faq p{color:#475569;margin:0;padding:0 16px 16px}
footer{border-top:1px solid #e2e8f0;padding:24px 0;color:#94a3b8;font-size:13px}
`;

function htmlShell(opts: {
  title: string;
  description: string;
  accent: string;
  body: string;
  head?: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(opts.title)}</title>
<meta name="description" content="${esc(opts.description)}">
<meta property="og:title" content="${esc(opts.title)}">
<meta property="og:description" content="${esc(opts.description)}">
<meta property="og:type" content="article">
${opts.head ?? ""}
<style>:root{--accent:${esc(opts.accent)}}${BASE_CSS}</style>
</head>
<body>
${opts.body}
</body>
</html>`;
}

function metaLine(p: ExportPost, author: string): string {
  const parts: string[] = [];
  if (p.publishedAt) parts.push(fmtDate(p.publishedAt));
  parts.push(readingTimeMinutes(p.content) + " min read");
  parts.push("by " + author);
  return parts.join(" · ");
}

function postPage(
  p: ExportPost,
  contentHtml: string,
  cover: string | null,
  author: string,
  accent: string,
  siteName: string
): string {
  const tags = tagsToArray(p.tags);
  const faqs = parseFaqs(p.faqs);
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: p.title,
        description: p.metaDescription || p.excerpt || undefined,
        image: cover || undefined,
        datePublished: p.publishedAt ? p.publishedAt.toISOString() : undefined,
        dateModified: p.updatedAt.toISOString(),
        author: { "@type": "Person", name: author },
        publisher: { "@type": "Organization", name: siteName },
      },
      ...(faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.a,
                },
              })),
            },
          ]
        : []),
    ],
  };
  const faqHtml = faqs.length
    ? `<section class="faqs"><h2>FAQs</h2>${faqs
        .map(
          (faq) =>
            `<details class="faq"><summary>${esc(faq.q)}</summary><p>${esc(faq.a)}</p></details>`
        )
        .join("")}</section>`
    : "";
  const body = `
<div class="wrap">
  <div class="site-head"><a href="../index.html">${esc(siteName)}</a></div>
  <article class="article">
    <a class="back" href="../index.html">← All posts</a>
    <div style="margin-top:18px"><span class="tag">${esc(TYPE_LABELS[p.type] ?? p.type)}</span></div>
    <h1 class="title">${esc(p.title)}</h1>
    <div class="meta">${esc(metaLine(p, author))}</div>
    ${tags.length ? `<div class="chips">${tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>` : ""}
    ${cover ? `<img class="cover" src="${esc(cover)}" alt="">` : ""}
    <div class="content">${contentHtml}</div>
    ${faqHtml}
  </article>
  <footer>${esc(siteName)} · Published with EmbedCMS · This copy is yours to host anywhere.</footer>
</div>`;
  return htmlShell({
    title: p.metaTitle || p.title,
    description: p.metaDescription || p.excerpt || "",
    accent,
    body,
    head: `<script type="application/ld+json">${jsonForHtml(schema)}</script>`,
  });
}

function indexPage(
  siteName: string,
  posts: ExportPost[],
  imageMap: Map<string, string>,
  accent: string,
  author: string
): string {
  const cards = posts
    .map((p) => {
      const cover = p.coverImage
        ? imageMap.has(p.coverImage)
          ? "images/" + imageMap.get(p.coverImage)
          : p.coverImage
        : null;
      return `<a class="card" href="posts/${esc(p.slug)}.html">
  ${cover ? `<div class="card-img" style="background-image:url('${esc(cover)}')"></div>` : ""}
  <div class="card-body">
    <span class="tag">${esc(TYPE_LABELS[p.type] ?? p.type)}</span>
    <h3 class="card-title">${esc(p.title)}</h3>
    ${p.excerpt ? `<p class="card-excerpt">${esc(p.excerpt)}</p>` : ""}
    <span class="meta">${esc(metaLine(p, author))}</span>
  </div>
</a>`;
    })
    .join("\n");
  const body = `
<div class="wrap">
  <div class="site-head"><a href="index.html">${esc(siteName)}</a></div>
  ${posts.length ? `<div class="grid">${cards}</div>` : `<p class="meta" style="padding:48px 0">No published posts yet.</p>`}
  <footer>${esc(siteName)} · Exported from EmbedCMS</footer>
</div>`;
  return htmlShell({
    title: siteName,
    description: `Articles and posts from ${siteName}.`,
    accent,
    body,
  });
}

function markdownSource(p: ExportPost, author: string): string {
  const fm = [
    "---",
    `title: ${p.title}`,
    `slug: ${p.slug}`,
    `type: ${p.type}`,
    `author: ${author}`,
    p.publishedAt ? `published: ${p.publishedAt.toISOString()}` : "",
    p.tags ? `tags: ${tagsToArray(p.tags).join(", ")}` : "",
    p.excerpt ? `excerpt: ${p.excerpt.replace(/\n/g, " ")}` : "",
    "---",
    "",
  ]
    .filter(Boolean)
    .join("\n");
  return fm + (p.content || "");
}

function rssFeed(
  siteName: string,
  domain: string | null,
  contentPath: string,
  posts: ExportPost[],
  author: string
): string {
  const items = posts
    .map((p) => {
      const link =
        postPublicUrl(domain, contentPath, p.slug) || `posts/${p.slug}.html`;
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${escapeXml(p.slug)}</guid>
      ${p.publishedAt ? `<pubDate>${p.publishedAt.toUTCString()}</pubDate>` : ""}
      <dc:creator>${escapeXml(author)}</dc:creator>
      ${p.excerpt ? `<description>${escapeXml(p.excerpt)}</description>` : ""}
    </item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <link>${escapeXml(domain ? `https://${domain.replace(/^https?:\/\//, "")}` : "")}</link>
    <description>${escapeXml(siteName)} feed</description>
${items}
  </channel>
</rss>`;
}

function sitemapXml(
  domain: string | null,
  contentPath: string,
  posts: ExportPost[]
): string {
  const urls = posts
    .map((p) => {
      const loc =
        postPublicUrl(domain, contentPath, p.slug) || `posts/${p.slug}.html`;
      return `  <url><loc>${escapeXml(loc)}</loc>${
        p.updatedAt ? `<lastmod>${p.updatedAt.toISOString()}</lastmod>` : ""
      }</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

function readme(siteName: string, count: number): string {
  return `${siteName} — content export
${"=".repeat(siteName.length + 18)}

This folder is a complete, self-contained copy of your ${count} published post(s).
It does NOT depend on EmbedCMS — you own it and can host it anywhere.

What's inside
-------------
  index.html        Homepage listing every post
  posts/*.html      One ready-to-publish HTML page per post (SEO meta included)
  posts/*.md        The original Markdown source of each post
  images/           Every cover and in-post image, downloaded for offline use
  feed.xml          RSS 2.0 feed
  sitemap.xml       XML sitemap (submit to Google Search Console)
  data.json         Full structured dump of all posts (including drafts)

How to host it
--------------
  • Drag this folder into Netlify Drop, Vercel, GitHub Pages, or any static host.
  • Or upload it to your existing web server via FTP.
  • Open index.html locally to preview — it works straight from disk.

Exported ${new Date().toISOString()}.
`;
}

/* ----------------------------- Helpers ----------------------------------- */

function esc(s: string | null | undefined): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)
  );
}

function jsonForHtml(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function extractImageUrls(markdown: string): string[] {
  const out: string[] = [];
  const re = /!\[[^\]]*\]\(([^)\s]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown || ""))) out.push(m[1]);
  return out;
}

function rewriteImages(
  html: string,
  imageMap: Map<string, string>,
  prefix: string
): string {
  let out = html;
  for (const [url, name] of imageMap) {
    out = out.split(`src="${url}"`).join(`src="${prefix}${name}"`);
  }
  return out;
}

async function tryFetchImage(
  url: string
): Promise<{ name: string; data: Buffer } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > 15_000_000) return null;
    const ext = extFor(res.headers.get("content-type"), url);
    const hash = createHash("sha1").update(url).digest("hex").slice(0, 12);
    return { name: `${hash}.${ext}`, data: buf };
  } catch {
    return null;
  }
}

function extFor(contentType: string | null, url: string): string {
  const ct = (contentType || "").toLowerCase();
  if (ct.includes("png")) return "png";
  if (ct.includes("jpeg") || ct.includes("jpg")) return "jpg";
  if (ct.includes("webp")) return "webp";
  if (ct.includes("gif")) return "gif";
  if (ct.includes("svg")) return "svg";
  const m = url.split("?")[0].match(/\.([a-z0-9]{3,4})$/i);
  return m ? m[1].toLowerCase() : "img";
}
