import "server-only";
import { COLLECTIONS } from "./config";
import { getStore } from "./store";
import { contentDir, parsePost, type Post } from "./posts";

/** Load every post in one collection from the content store. */
export async function loadCollection(key: string): Promise<Post[]> {
  const store = await getStore();
  const entries = await store.list(contentDir(key));
  const posts: Post[] = [];
  for (const e of entries) {
    if (!/\.mdx?$/.test(e.path)) continue;
    const file = await store.read(e.path);
    if (!file) continue;
    posts.push(parsePost(key, e.path, file.content, file.sha));
  }
  return posts;
}

/** Load all posts across all collections, newest first. */
export async function loadAllPosts(): Promise<Post[]> {
  const all: Post[] = [];
  for (const c of COLLECTIONS) {
    all.push(...(await loadCollection(c.key)));
  }
  return all.sort((a, b) => (a.frontmatter.date < b.frontmatter.date ? 1 : -1));
}

/** Load a single post by collection + slug (for editing / preview). */
export async function loadPost(collectionKey: string, slug: string): Promise<Post | null> {
  const posts = await loadCollection(collectionKey);
  return posts.find((p) => p.slug === slug) ?? null;
}
