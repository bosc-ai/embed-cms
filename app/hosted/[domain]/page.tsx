import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteByDomain, listPublished } from "@/lib/blog";
import { BlogIndex } from "@/components/HostedBlog";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain } = await params;
  const site = await getSiteByDomain(decodeURIComponent(domain));
  if (!site) return { title: "Blog" };
  return {
    title: `Blog — ${site.name}`,
    description: `Articles, guides and updates from ${site.name}.`,
  };
}

export default async function HostedBlogIndex({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  const site = await getSiteByDomain(decodeURIComponent(domain));
  if (!site) notFound();
  const posts = await listPublished(site.id);
  // Served at the domain root, so links are root-relative.
  return <BlogIndex site={site} posts={posts} basePath="" homeHref="/" />;
}
