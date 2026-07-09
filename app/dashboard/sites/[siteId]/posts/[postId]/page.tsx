import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { blogUrls } from "@/lib/blog";
import { originFromHeaders } from "@/lib/reqUrl";
import PostEditor from "@/components/PostEditor";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ siteId: string; postId: string }>;
}) {
  const user = await requireUser();
  const { siteId, postId } = await params;

  const post = await prisma.post.findFirst({
    where: { id: postId, siteId, site: { userId: user.id } },
    include: { site: { select: { publicKey: true, blogBaseUrl: true } } },
  });
  if (!post) notFound();

  const liveBaseUrl = blogUrls({
    blogBaseUrl: post.site.blogBaseUrl,
    key: post.site.publicKey,
    fallbackOrigin: await originFromHeaders(),
  }).indexUrl;

  return (
    <PostEditor
      siteId={siteId}
      liveBaseUrl={liveBaseUrl}
      post={{
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        coverImage: post.coverImage,
        content: post.content,
        type: post.type,
        status: post.status,
        tags: post.tags,
        metaTitle: post.metaTitle,
        metaDescription: post.metaDescription,
        publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
        cardColor: post.cardColor,
        subCategory: post.subCategory,
        keywords: post.keywords,
        faqs: post.faqs,
      }}
    />
  );
}
