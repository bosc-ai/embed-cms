import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSiteByDomain, listPublished, blogUrls } from "@/lib/blog";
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
  // Served at the domain root by default (links root-relative), unless the
  // customer configured an explicit public blog URL/path.
  const basePath = site.blogBaseUrl
    ? blogUrls({ blogBaseUrl: site.blogBaseUrl, fallbackOrigin: "" }).basePath
    : "";
  return (
    <BlogIndex site={site} posts={posts} basePath={basePath} homeHref={basePath || "/"} />
  );
}
