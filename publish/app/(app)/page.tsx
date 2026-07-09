import { requireUser } from "@/lib/auth";
import { loadAllPosts } from "@/lib/content";
import { COLLECTIONS } from "@/lib/config";
import Dashboard, { type PostSummary } from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const username = await requireUser();
  const posts = await loadAllPosts();

  const summaries: PostSummary[] = posts.map((p) => ({
    collection: p.collection,
    slug: p.slug,
    url: p.url,
    title: p.frontmatter.title,
    description: p.frontmatter.description,
    date: p.frontmatter.date,
    draft: p.frontmatter.draft ?? false,
    cover: p.frontmatter.cover ?? null,
    readTime: p.readTime,
    error: p.error ?? null,
  }));

  const collections = COLLECTIONS.map((c) => ({ key: c.key, path: c.path, title: c.title }));

  return <Dashboard username={username} posts={summaries} collections={collections} />;
}
