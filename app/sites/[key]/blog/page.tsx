import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteByKey, listPublished } from "@/lib/blog";
import { BlogIndex } from "@/components/HostedBlog";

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
  return <BlogIndex site={site} posts={posts} basePath={`/sites/${key}/blog`} />;
}
