import "server-only";
import { prisma } from "./db";
import { renderMarkdown } from "./markdown";
import { parseFaqs, readingTimeMinutes, tagsToArray, type FaqEntry } from "./content";

export type BlogSite = {
  id: string;
  name: string;
  themeColor: string;
  author: string;
  blogBaseUrl: string | null;
  logo: string | null;
};

/**
 * Resolve the public URLs for a site's blog. When the customer has set their
 * real blog URL (e.g. https://sheetpilot.in/blog), canonical/OG links and the
 * internal navigation all use THAT — so pages served on their main domain via a
 * reverse proxy carry a correct self-referencing canonical (no cross-domain
 * canonical, no redirect). Otherwise we fall back to the hosted URL on our app.
 */
export function blogUrls(opts: {
  blogBaseUrl: string | null;
  key?: string;
  fallbackOrigin: string;
}): { basePath: string; indexUrl: string; canonicalFor: (slug: string) => string } {
  if (opts.blogBaseUrl) {
    const clean = opts.blogBaseUrl.trim().replace(/\/+$/, "");
    let path = "/";
    try {
      path = new URL(clean).pathname || "/";
    } catch {
      /* not an absolute URL — treat as-is below */
    }
    const basePath = path === "/" ? "" : path.replace(/\/+$/, "");
    return {
      basePath,
      indexUrl: clean,
      canonicalFor: (slug: string) => `${clean}/${slug}`,
    };
  }
  const base = `${opts.fallbackOrigin}/sites/${opts.key}/blog`;
  return {
    basePath: `/sites/${opts.key}/blog`,
    indexUrl: base,
    canonicalFor: (slug: string) => `${base}/${slug}`,
  };
}

export type BlogListItem = {
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  type: string;
  tags: string[];
  publishedAt: Date | null;
  readingTime: number;
};

export type BlogPost = BlogListItem & {
  contentHtml: string;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt: Date;
  faqs: FaqEntry[];
};

function toSite(site: {
  id: string;
  name: string;
  themeColor: string;
  blogBaseUrl: string | null;
  logoUrl: string | null;
  user: { name: string | null } | null;
}): BlogSite {
  return {
    id: site.id,
    name: site.name,
    themeColor: site.themeColor,
    author: site.user?.name || "Team",
    blogBaseUrl: site.blogBaseUrl,
    logo: site.logoUrl,
  };
}

const SITE_SELECT = {
  id: true,
  name: true,
  themeColor: true,
  blogBaseUrl: true,
  logoUrl: true,
  user: { select: { name: true } },
} as const;

const MOCK_SITE: BlogSite = {
  id: "pub_demo_id",
  name: "Demo Blog",
  themeColor: "#10b981",
  author: "Demo User",
  blogBaseUrl: null,
  logo: null,
};

const MOCK_POSTS_DATA: BlogPost[] = [
  {
    title: "Getting Started with EmbedCMS",
    slug: "getting-started-with-embedcms",
    excerpt: "Learn how to easily integrate headless content into your static or dynamic websites in under two minutes.",
    coverImage: null,
    type: "blog",
    tags: ["guide", "integration"],
    publishedAt: new Date("2026-07-08T12:00:00Z"),
    readingTime: 2,
    contentHtml: "<p>Welcome to EmbedCMS! This is a live mock post showing how your articles will render once published. Integrate in minutes by copy-pasting the script from the dashboard.</p>",
    metaTitle: "Getting Started with EmbedCMS",
    metaDescription: "Learn how to easily integrate headless content into your static or dynamic websites in under two minutes.",
    updatedAt: new Date("2026-07-08T12:00:00Z"),
    faqs: [],
  },
  {
    title: "Optimizing Blog SEO with Reverse Proxies",
    slug: "optimizing-blog-seo-with-reverse-proxies",
    excerpt: "Discover how a simple CNAME or proxy redirect can server-render your blog pages under your own domain to boost search rankings.",
    coverImage: null,
    type: "blog",
    tags: ["seo", "proxy"],
    publishedAt: new Date("2026-07-08T11:00:00Z"),
    readingTime: 4,
    contentHtml: "<p>Using a reverse proxy is the gold standard for SEO when it comes to headless content platforms. It ensures web crawlers see fully rendered HTML directly under your main domain, rather than loading empty containers client-side.</p>",
    metaTitle: "Optimizing Blog SEO with Reverse Proxies",
    metaDescription: "Discover how a CNAME or proxy redirect can server-render your blog pages.",
    updatedAt: new Date("2026-07-08T11:00:00Z"),
    faqs: [],
  }
];

export async function getSiteByKey(publicKey: string): Promise<BlogSite | null> {
  if (publicKey === "pub_demo") {
    return MOCK_SITE;
  }
  try {
    const site = await prisma.site.findUnique({
      where: { publicKey },
      select: SITE_SELECT,
    });
    return site ? toSite(site) : null;
  } catch (err) {
    console.error("[blog] Failed to fetch site by key:", err);
    return MOCK_SITE;
  }
}

export async function getSiteByDomain(customDomain: string): Promise<BlogSite | null> {
  try {
    const site = await prisma.site.findUnique({
      where: { customDomain },
      select: SITE_SELECT,
    });
    return site ? toSite(site) : null;
  } catch (err) {
    console.error("[blog] Failed to fetch site by domain:", err);
    return null;
  }
}

export async function listPublished(siteId: string): Promise<BlogListItem[]> {
  if (siteId === "pub_demo_id") {
    return MOCK_POSTS_DATA;
  }
  try {
    const rows = await prisma.post.findMany({
      where: { siteId, status: "published", publishedAt: { lte: new Date() } },
      orderBy: { publishedAt: "desc" },
      select: {
        title: true,
        slug: true,
        excerpt: true,
        coverImage: true,
        type: true,
        tags: true,
        publishedAt: true,
        content: true,
      },
    });
    return rows.map((p) => ({
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      coverImage: p.coverImage,
      type: p.type,
      tags: tagsToArray(p.tags),
      publishedAt: p.publishedAt,
      readingTime: readingTimeMinutes(p.content),
    }));
  } catch (err) {
    console.error("[blog] Failed to list published posts:", err);
    return MOCK_POSTS_DATA;
  }
}

export async function getPublishedPost(
  siteId: string,
  slug: string
): Promise<BlogPost | null> {
  if (siteId === "pub_demo_id") {
    return MOCK_POSTS_DATA.find((p) => p.slug === slug) || null;
  }
  try {
    const p = await prisma.post.findFirst({
      where: {
        siteId,
        slug,
        status: "published",
        publishedAt: { lte: new Date() },
      },
    });
    if (!p) return null;
    return {
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      coverImage: p.coverImage,
      type: p.type,
      tags: tagsToArray(p.tags),
      publishedAt: p.publishedAt,
      readingTime: readingTimeMinutes(p.content),
      contentHtml: renderMarkdown(p.content),
      metaTitle: p.metaTitle,
      metaDescription: p.metaDescription,
      updatedAt: p.updatedAt,
      faqs: parseFaqs(p.faqs),
    };
  } catch (err) {
    console.error("[blog] Failed to get published post detail:", err);
    return MOCK_POSTS_DATA.find((p) => p.slug === slug) || null;
  }
}

/** A few other recent posts for the "More to read" section. */
export async function listRelated(
  siteId: string,
  excludeSlug: string,
  limit = 3
): Promise<BlogListItem[]> {
  try {
    const all = await listPublished(siteId);
    return all.filter((p) => p.slug !== excludeSlug).slice(0, limit);
  } catch (err) {
    console.error("[blog] Failed to list related posts:", err);
    return MOCK_POSTS_DATA.filter((p) => p.slug !== excludeSlug).slice(0, limit);
  }
}
