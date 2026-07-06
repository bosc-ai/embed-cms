import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteByKey, getPublishedPost, listRelated, blogUrls } from "@/lib/blog";
import { BlogArticle } from "@/components/HostedBlog";
import { originFromHeaders } from "@/lib/reqUrl";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string; slug: string }>;
}): Promise<Metadata> {
  const { key, slug } = await params;
  const site = await getSiteByKey(key);
  if (!site) return { title: "Not found" };
  const post = await getPublishedPost(site.id, slug);
  if (!post) return { title: "Not found" };

  const origin = await originFromHeaders();
  const urls = blogUrls({ blogBaseUrl: site.blogBaseUrl, key, fallbackOrigin: origin });
  const canonical = urls.canonicalFor(slug);
  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt || undefined;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: "article",
      url: canonical,
      images: post.coverImage ? [post.coverImage] : undefined,
      publishedTime: post.publishedAt
        ? new Date(post.publishedAt).toISOString()
        : undefined,
    },
    twitter: {
      card: post.coverImage ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}

export default async function SiteBlogPost({
  params,
}: {
  params: Promise<{ key: string; slug: string }>;
}) {
  const { key, slug } = await params;
  const site = await getSiteByKey(key);
  if (!site) notFound();
  const post = await getPublishedPost(site.id, slug);
  if (!post) notFound();
  const related = await listRelated(site.id, slug);
  const origin = await originFromHeaders();
  const urls = blogUrls({ blogBaseUrl: site.blogBaseUrl, key, fallbackOrigin: origin });

  return (
    <BlogArticle
      site={site}
      post={post}
      related={related}
      basePath={urls.basePath}
      canonicalUrl={urls.canonicalFor(slug)}
    />
  );
}
