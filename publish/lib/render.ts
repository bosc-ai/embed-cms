// Server/build-only. Shared by preview (Next) and the generator (standalone
// script), so no "server-only" guard — see markdown.ts for the rationale.
import { renderMarkdown } from "./markdown";
import { getCollection, siteConfig } from "./config";
import { siteTemplate, type SiteTemplate } from "./template";
import type { Post } from "./posts";

/**
 * THE renderer (spec §3.4). Turns a Post into the exact static HTML a visitor
 * gets. Preview calls it now; the static generator (Phase 3) calls the same
 * function — one renderer, two callers, so WYSIWYG is literally true.
 */
export function renderPostPage(post: Post, opts: { template?: SiteTemplate; preview?: boolean } = {}): string {
  const template = opts.template ?? siteTemplate();
  const col = getCollection(post.collection);
  const fm = post.frontmatter;

  const pageTitle = fm.metaTitle || fm.title;
  const description = fm.description || "";
  const canonical = fm.canonical || absUrl(post.url);
  const noindex = Boolean(opts.preview || fm.noindex || fm.draft);
  const image = fm.cover ? absUrl(fm.cover) : siteConfig.defaultOgImage || "";
  const contentHtml = renderMarkdown(post.body);
  const author = fm.author || siteConfig.brandName;
  const tags = fm.tags ?? [];
  const faqs = fm.faq ?? [];

  const head = renderHead({
    pageTitle,
    description,
    canonical,
    noindex,
    image,
    fm,
    post,
    col,
    author,
    template,
  });

  const banner = opts.preview
    ? `<div class="pb-preview-banner">PREVIEW — not published${fm.draft ? " · draft" : ""}. This page is set to noindex.</div>`
    : "";

  const body = `
${banner}
${template.header}
<main class="pb-main">
  <article class="pb-article">
    ${col ? `<div class="pb-eyebrow">${esc(col.title)}</div>` : ""}
    <h1 class="pb-title">${esc(fm.title)}</h1>
    <div class="pb-meta">${esc(metaLine(fm.date, post.readTime, author))}</div>
    ${tags.length ? `<div class="pb-tags">${tags.map((t) => `<span class="pb-chip">${esc(t)}</span>`).join("")}</div>` : ""}
    ${fm.cover ? `<img class="pb-cover" src="${esc(fm.cover)}" alt="${esc(fm.coverAlt || "")}" width="1200" height="630">` : ""}
    <div class="prose-body">${contentHtml}</div>
    ${renderFaqs(faqs)}
  </article>
</main>
${template.footer}`;

  return `<!doctype html>
<html lang="en">
<head>
${head}
<style>${BASE_CSS}</style>
${template.headExtra}
</head>
<body class="pb-body">
${body}
</body>
</html>`;
}

/* ------------------------------- head + SEO ------------------------------- */

function renderHead(a: {
  pageTitle: string;
  description: string;
  canonical: string;
  noindex: boolean;
  image: string;
  fm: Post["frontmatter"];
  post: Post;
  col: ReturnType<typeof getCollection>;
  author: string;
  template: SiteTemplate;
}): string {
  const fullTitle = `${a.pageTitle} · ${siteConfig.brandName}`;
  const parts: string[] = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${esc(fullTitle)}</title>`,
    a.description ? `<meta name="description" content="${esc(a.description)}">` : "",
    `<link rel="canonical" href="${esc(a.canonical)}">`,
    a.noindex ? `<meta name="robots" content="noindex, nofollow">` : `<meta name="robots" content="index, follow">`,
    // Open Graph
    `<meta property="og:type" content="article">`,
    `<meta property="og:title" content="${esc(a.pageTitle)}">`,
    a.description ? `<meta property="og:description" content="${esc(a.description)}">` : "",
    `<meta property="og:url" content="${esc(a.canonical)}">`,
    `<meta property="og:site_name" content="${esc(siteConfig.brandName)}">`,
    a.image ? `<meta property="og:image" content="${esc(a.image)}">` : "",
    a.fm.date ? `<meta property="article:published_time" content="${esc(isoDate(a.fm.date))}">` : "",
    a.fm.updated ? `<meta property="article:modified_time" content="${esc(isoDate(a.fm.updated))}">` : "",
    // Twitter
    `<meta name="twitter:card" content="${a.image ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${esc(a.pageTitle)}">`,
    a.description ? `<meta name="twitter:description" content="${esc(a.description)}">` : "",
    a.image ? `<meta name="twitter:image" content="${esc(a.image)}">` : "",
    a.fm.keywords ? `<meta name="keywords" content="${esc(a.fm.keywords)}">` : "",
    `<script type="application/ld+json">${jsonLd(a)}</script>`,
  ];
  return parts.filter(Boolean).join("\n");
}

function jsonLd(a: {
  pageTitle: string;
  description: string;
  canonical: string;
  image: string;
  fm: Post["frontmatter"];
  post: Post;
  col: ReturnType<typeof getCollection>;
  author: string;
}): string {
  const graph: unknown[] = [];

  graph.push({
    "@type": a.col?.schemaType ?? "Article",
    headline: a.fm.title,
    description: a.description || undefined,
    image: a.image || undefined,
    datePublished: a.fm.date ? isoDate(a.fm.date) : undefined,
    dateModified: isoDate(a.fm.updated || a.fm.date),
    author: { "@type": "Person", name: a.author },
    publisher: {
      "@type": "Organization",
      name: siteConfig.brandName,
      logo: siteConfig.defaultOgImage ? { "@type": "ImageObject", url: siteConfig.defaultOgImage } : undefined,
    },
    mainEntityOfPage: a.canonical,
    url: a.canonical,
  });

  // BreadcrumbList: Home → Collection → Post
  const crumbs = [
    { name: siteConfig.brandName, url: absUrl("/") },
    a.col ? { name: a.col.title, url: absUrl(`/${a.col.path}`) } : null,
    { name: a.fm.title, url: a.canonical },
  ].filter(Boolean) as { name: string; url: string }[];
  graph.push({
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  });

  const faqs = a.fm.faq ?? [];
  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  return jsonForHtml({ "@context": "https://schema.org", "@graph": graph });
}

/* -------------------------------- helpers -------------------------------- */

function renderFaqs(faqs: { q: string; a: string }[]): string {
  if (!faqs.length) return "";
  return `<section class="pb-faqs"><h2>FAQs</h2>${faqs
    .map((f) => `<details class="pb-faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
    .join("")}</section>`;
}

function metaLine(date: string, readTime: number, author: string): string {
  const parts: string[] = [];
  if (date) parts.push(fmtDate(date));
  parts.push(`${readTime} min read`);
  if (author) parts.push(`by ${author}`);
  return parts.join(" · ");
}

export function absUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return siteConfig.siteUrl + (pathOrUrl.startsWith("/") ? pathOrUrl : "/" + pathOrUrl);
}

function isoDate(date: string): string {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? date : d.toISOString();
}

function fmtDate(date: string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function esc(s: string): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function jsonForHtml(value: unknown): string {
  return JSON.stringify(value, (_k, v) => (v === undefined ? undefined : v)).replace(/</g, "\\u003c");
}

const BASE_CSS = `
*{box-sizing:border-box}
.pb-body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;line-height:1.65;background:#fff}
.pb-wrap{max-width:1080px;margin:0 auto;padding:0 24px}
.pb-site-header{border-bottom:1px solid #e2e8f0}
.pb-site-header .pb-wrap{display:flex;align-items:center;justify-content:space-between;padding-top:18px;padding-bottom:18px}
.pb-brand{font-weight:800;font-size:18px;color:inherit;text-decoration:none}
.pb-nav{display:flex;gap:18px}
.pb-nav a{color:#475569;text-decoration:none;font-size:14px;font-weight:500}
.pb-nav a:hover{color:#0f172a}
.pb-main{max-width:720px;margin:0 auto;padding:40px 24px 72px}
.pb-eyebrow{color:#16a34a;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.04em;margin-bottom:10px}
.pb-title{font-size:36px;line-height:1.15;font-weight:800;margin:0 0 12px;letter-spacing:-.02em}
.pb-meta{color:#94a3b8;font-size:14px;margin-bottom:14px}
.pb-tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px}
.pb-chip{font-size:12px;color:#475569;background:#f1f5f9;border-radius:999px;padding:2px 10px}
.pb-cover{width:100%;height:auto;border-radius:16px;margin:8px 0 24px}
.prose-body{font-size:17px}
.prose-body h1,.prose-body h2,.prose-body h3{font-weight:700;line-height:1.25;margin:1.4em 0 .5em}
.prose-body h1{font-size:1.6em}.prose-body h2{font-size:1.35em}.prose-body h3{font-size:1.15em}
.prose-body p,.prose-body ul,.prose-body ol,.prose-body blockquote,.prose-body pre{margin:.85em 0}
.prose-body ul{list-style:disc;padding-left:1.4em}.prose-body ol{list-style:decimal;padding-left:1.4em}
.prose-body a{color:#16a34a}
.prose-body img{max-width:100%;height:auto;border-radius:8px}
.prose-body blockquote{border-left:3px solid #cbd5e1;padding-left:1rem;color:#475569}
.prose-body pre{background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:8px;overflow-x:auto;font-size:.9em}
.prose-body :not(pre)>code{background:#e2e8f0;padding:.1em .35em;border-radius:4px;font-size:.9em}
.pb-faqs{margin-top:40px;border-top:1px solid #e2e8f0;padding-top:24px}
.pb-faqs h2{font-size:22px;margin:0 0 14px}
.pb-faq{border:1px solid #e2e8f0;border-radius:12px;margin:10px 0;overflow:hidden}
.pb-faq summary{cursor:pointer;font-weight:700;padding:14px 16px;list-style:none}
.pb-faq summary::-webkit-details-marker{display:none}
.pb-faq p{color:#475569;margin:0;padding:0 16px 16px}
.pb-site-footer{border-top:1px solid #e2e8f0;color:#94a3b8;font-size:13px}
.pb-site-footer .pb-wrap{padding-top:24px;padding-bottom:24px}
.pb-preview-banner{background:#f59e0b;color:#1c1917;text-align:center;padding:8px 16px;font-size:13px;font-weight:700;position:sticky;top:0;z-index:10}
.pb-listing{max-width:1080px}
.pb-lede{color:#64748b;font-size:16px;margin:-4px 0 24px}
.pb-empty{color:#94a3b8;padding:48px 0}
.pb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:24px;padding:8px 0 24px}
.pb-card{display:flex;flex-direction:column;text-decoration:none;color:inherit;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#fff;transition:box-shadow .15s,transform .15s}
.pb-card:hover{box-shadow:0 10px 30px rgba(15,23,42,.10);transform:translateY(-2px)}
.pb-card-img{height:170px;background-size:cover;background-position:center;background-color:#f1f5f9}
.pb-card-b{padding:18px;display:flex;flex-direction:column;gap:8px}
.pb-card-t{font-size:18px;font-weight:700;margin:0;line-height:1.3}
.pb-card-d{margin:0;font-size:14px;color:#64748b}
.pb-card-m{font-size:12px;color:#94a3b8;margin-top:auto}
`;

/* ------------------------- listing + 404 renderers ------------------------ */

export function renderListingPage(
  collection: { key: string; path: string; title: string; lede: string },
  posts: Post[],
  opts: { template?: SiteTemplate } = {},
): string {
  const template = opts.template ?? siteTemplate();
  const url = absUrl(`/${collection.path}`);
  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${esc(collection.title)} · ${esc(siteConfig.brandName)}</title>`,
    `<meta name="description" content="${esc(collection.lede)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta name="robots" content="index, follow">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(collection.title)}">`,
    `<meta property="og:description" content="${esc(collection.lede)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:site_name" content="${esc(siteConfig.brandName)}">`,
  ].join("\n");

  const cards = posts
    .map((p) => {
      const fm = p.frontmatter;
      return `<a class="pb-card" href="${esc(p.url)}">
  ${fm.cover ? `<div class="pb-card-img" style="background-image:url('${esc(fm.cover)}')"></div>` : ""}
  <div class="pb-card-b">
    <h3 class="pb-card-t">${esc(fm.title)}</h3>
    ${fm.description ? `<p class="pb-card-d">${esc(fm.description)}</p>` : ""}
    <span class="pb-card-m">${esc(metaLine(fm.date, p.readTime, fm.author || siteConfig.brandName))}</span>
  </div>
</a>`;
    })
    .join("\n");

  const body = `
${template.header}
<main class="pb-main pb-listing">
  <h1 class="pb-title">${esc(collection.title)}</h1>
  <p class="pb-lede">${esc(collection.lede)}</p>
  ${posts.length ? `<div class="pb-grid">${cards}</div>` : `<p class="pb-empty">No posts yet.</p>`}
</main>
${template.footer}`;

  return `<!doctype html>
<html lang="en">
<head>
${head}
<style>${BASE_CSS}</style>
${template.headExtra}
</head>
<body class="pb-body">
${body}
</body>
</html>`;
}

export function render404Page(opts: { template?: SiteTemplate } = {}): string {
  const template = opts.template ?? siteTemplate();
  const body = `
${template.header}
<main class="pb-main" style="text-align:center;padding-top:72px">
  <h1 class="pb-title">Page not found</h1>
  <p class="pb-lede">The page you're looking for doesn't exist or has moved.</p>
  <p><a href="/" style="color:#16a34a;font-weight:600;text-decoration:none">Go to the homepage &rarr;</a></p>
</main>
${template.footer}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found · ${esc(siteConfig.brandName)}</title>
<meta name="robots" content="noindex">
<style>${BASE_CSS}</style>
${template.headExtra}
</head>
<body class="pb-body">
${body}
</body>
</html>`;
}
