import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteByKey, listPublished, blogUrls } from "@/lib/blog";
import { BlogIndex } from "@/components/HostedBlog";
import { originFromHeaders } from "@/lib/reqUrl";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const site = await getSiteByKey(key);
  if (!site) return { title: "Blog" };
  return {
    title: `Blog — ${site.name}`,
    description: `Articles, guides and updates from ${site.name}.`,
  };
}

export default async function SiteBlogIndex({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const site = await getSiteByKey(key);
  if (!site) notFound();
  const posts = await listPublished(site.id);
  const origin = await originFromHeaders();
  const urls = blogUrls({ blogBaseUrl: site.blogBaseUrl, key, fallbackOrigin: origin });
  return (
    <BlogIndex
      site={site}
      posts={posts}
      basePath={urls.basePath}
      homeHref={urls.basePath || "/"}
    />
  );
}
