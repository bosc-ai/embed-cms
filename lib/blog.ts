import "server-only";
import { prisma } from "./db";
import { renderMarkdown } from "./markdown";
import { readingTimeMinutes, tagsToArray } from "./content";

export type BlogSite = {
  id: string;
  name: string;
  themeColor: string;
  author: string;
  blogBaseUrl: string | null;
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
};

function toSite(site: {
  id: string;
  name: string;
  themeColor: string;
  blogBaseUrl: string | null;
  user: { name: string | null } | null;
}): BlogSite {
  return {
    id: site.id,
    name: site.name,
    themeColor: site.themeColor,
    author: site.user?.name || "Team",
    blogBaseUrl: site.blogBaseUrl,
  };
}

const SITE_SELECT = {
  id: true,
  name: true,
  themeColor: true,
  blogBaseUrl: true,
  user: { select: { name: true } },
} as const;

export async function getSiteByKey(publicKey: string): Promise<BlogSite | null> {
  const site = await prisma.site.findUnique({
    where: { publicKey },
    select: SITE_SELECT,
  });
  return site ? toSite(site) : null;
}

export async function getSiteByDomain(customDomain: string): Promise<BlogSite | null> {
  const site = await prisma.site.findUnique({
    where: { customDomain },
    select: SITE_SELECT,
  });
  return site ? toSite(site) : null;
}

export async function listPublished(siteId: string): Promise<BlogListItem[]> {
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
}

export async function getPublishedPost(
  siteId: string,
  slug: string
): Promise<BlogPost | null> {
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
  };
}

/** A few other recent posts for the "More to read" section. */
export async function listRelated(
  siteId: string,
  excludeSlug: string,
  limit = 3
): Promise<BlogListItem[]> {
  const all = await listPublished(siteId);
  return all.filter((p) => p.slug !== excludeSlug).slice(0, limit);
}
