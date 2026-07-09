import { prisma } from "@/lib/db";
import { corsJson, corsPreflight } from "@/lib/cors";
import { parseFaqs, readingTimeMinutes, tagsToArray } from "@/lib/content";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsPreflight();
}

// GET /api/v1/posts?site=pub_xxx&type=blog&tag=seo&q=growth&page=1&limit=20
// Public list of published posts for a site. Consumed by the embed script.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const publicKey = searchParams.get("site");
  const type = searchParams.get("type");
  const tag = searchParams.get("tag");
  const q = searchParams.get("q");
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 20));

  if (!publicKey) {
    return corsJson({ error: "Missing 'site' parameter" }, { status: 400 });
  }

  const site = await prisma.site.findUnique({
    where: { publicKey },
    include: { user: { select: { name: true } } },
  });
  if (!site) {
    return corsJson({ error: "Site not found" }, { status: 404 });
  }

  // Only posts that are published AND whose publish time has passed. A future
  // publishedAt therefore behaves as a schedule — it appears automatically.
  const where = {
    siteId: site.id,
    status: "published",
    publishedAt: { lte: new Date() },
    ...(type ? { type } : {}),
    ...(tag ? { tags: { contains: tag, mode: "insensitive" as const } } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { excerpt: { contains: q, mode: "insensitive" as const } },
            { tags: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const author = site.user?.name || "Team";

  const [total, rows] = await Promise.all([
    prisma.post.count({ where }),
    prisma.post.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        coverImage: true,
        type: true,
        tags: true,
        publishedAt: true,
        content: true,
        cardColor: true,
        subCategory: true,
        keywords: true,
        faqs: true,
      },
    }),
  ]);

  const posts = rows.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    coverImage: p.coverImage,
    type: p.type,
    tags: tagsToArray(p.tags),
    publishedAt: p.publishedAt,
    readingTime: readingTimeMinutes(p.content),
    author,
    cardColor: p.cardColor,
    subCategory: p.subCategory,
    keywords: p.keywords,
    faqs: parseFaqs(p.faqs),
  }));

  return corsJson(
    {
      site: { name: site.name, themeColor: site.themeColor },
      posts,
      page,
      limit,
      total,
      hasMore: page * limit < total,
    },
    { cache: true }
  );
}
