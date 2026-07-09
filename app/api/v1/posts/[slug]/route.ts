import { prisma } from "@/lib/db";
import { corsJson, corsPreflight } from "@/lib/cors";
import { renderMarkdown } from "@/lib/markdown";
import { parseFaqs, readingTimeMinutes, tagsToArray } from "@/lib/content";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return corsPreflight();
}

// GET /api/v1/posts/:slug?site=pub_xxx
// A single published post with rendered, sanitized HTML + SEO metadata.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const publicKey = searchParams.get("site");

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

  const post = await prisma.post.findFirst({
    where: {
      siteId: site.id,
      slug,
      status: "published",
      publishedAt: { lte: new Date() },
    },
  });
  if (!post) {
    return corsJson({ error: "Post not found" }, { status: 404 });
  }

  return corsJson(
    {
      site: { name: site.name, themeColor: site.themeColor },
      post: {
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        coverImage: post.coverImage,
        type: post.type,
        tags: tagsToArray(post.tags),
        publishedAt: post.publishedAt,
        readingTime: readingTimeMinutes(post.content),
        author: site.user?.name || "Team",
        cardColor: post.cardColor,
        subCategory: post.subCategory,
        keywords: post.keywords,
        faqs: parseFaqs(post.faqs),
        seo: {
          title: post.metaTitle || post.title,
          description: post.metaDescription || post.excerpt || "",
        },
        contentHtml: renderMarkdown(post.content),
      },
    },
    { cache: true }
  );
}
