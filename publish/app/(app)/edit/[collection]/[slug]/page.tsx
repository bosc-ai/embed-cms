import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { COLLECTIONS, getCollection } from "@/lib/config";
import { loadPost } from "@/lib/content";
import Editor, { type InitialPost } from "@/components/Editor";

export const dynamic = "force-dynamic";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ collection: string; slug: string }>;
}) {
  const username = await requireUser();
  const { collection, slug } = await params;
  if (!getCollection(collection)) notFound();

  const post = await loadPost(collection, slug);
  if (!post) notFound();

  const fm = post.frontmatter;
  const initial: InitialPost = {
    collection: post.collection,
    path: post.filePath,
    sha: post.sha,
    slug: post.slug,
    draft: fm.draft ?? false,
    title: fm.title,
    description: fm.description,
    date: fm.date,
    metaTitle: fm.metaTitle ?? "",
    canonical: fm.canonical ?? "",
    keywords: fm.keywords ?? "",
    noindex: fm.noindex ?? false,
    cover: fm.cover ?? "",
    coverAlt: fm.coverAlt ?? "",
    category: fm.category ?? "",
    author: fm.author ?? "",
    tags: fm.tags ?? [],
    faq: fm.faq ?? [],
    body: post.body,
  };

  const collections = COLLECTIONS.map((c) => ({ key: c.key, path: c.path, title: c.title }));

  return <Editor mode="edit" username={username} collections={collections} initialCollection={post.collection} post={initial} />;
}
