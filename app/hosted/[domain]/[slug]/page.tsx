import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteByDomain, getPublishedPost, listRelated, blogUrls } from "@/lib/blog";
import { BlogArticle } from "@/components/HostedBlog";
import { originFromHeaders } from "@/lib/reqUrl";

function hostedUrls(blogBaseUrl: string | null, origin: string) {
  if (blogBaseUrl) return blogUrls({ blogBaseUrl, fallbackOrigin: origin });
  return {
    basePath: "",
    indexUrl: origin,
    canonicalFor: (slug: string) => `${origin}/${slug}`,
  };
}

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string; slug: string }>;
}): Promise<Metadata> {
  const { domain, slug } = await params;
  const site = await getSiteByDomain(decodeURIComponent(domain));
  if (!site) return { title: "Not found" };
  const post = await getPublishedPost(site.id, slug);
  if (!post) return { title: "Not found" };

  const origin = await originFromHeaders();
  const canonical = hostedUrls(site.blogBaseUrl, origin).canonicalFor(slug);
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

export default async function HostedBlogPost({
  params,
}: {
  params: Promise<{ domain: string; slug: string }>;
}) {
  const { domain, slug } = await params;
  const site = await getSiteByDomain(decodeURIComponent(domain));
  if (!site) notFound();
  const post = await getPublishedPost(site.id, slug);
  if (!post) notFound();
  const related = await listRelated(site.id, slug);
  const origin = await originFromHeaders();
  const urls = hostedUrls(site.blogBaseUrl, origin);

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
