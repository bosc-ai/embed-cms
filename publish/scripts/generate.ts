import "./load-env";
import { promises as fs } from "fs";
import { existsSync } from "fs";
import path from "path";
import { COLLECTIONS, siteConfig } from "../lib/config";
import { parsePost, type Post } from "../lib/posts";
import { renderPostPage, renderListingPage, render404Page } from "../lib/render";
import { buildSitemap, buildRobots, buildFeed } from "../lib/seo";

/**
 * The static generator (spec §3.3, §7.3). Reads content/** from disk (at deploy
 * the content is already committed in the repo), renders every published post
 * and listing through the SHARED renderer, and emits a fully static, SEO-complete
 * site to dist/. Drafts are skipped. Clean URLs via /{path}/{slug}/index.html.
 */

const CONTENT_ROOT = process.env.CONTENT_DIR || ".";
const DIST = process.env.DIST_DIR || "./dist";

async function write(rel: string, contents: string) {
  const abs = path.join(DIST, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, contents, "utf8");
}

async function copyDir(from: string, to: string) {
  if (!existsSync(from)) return;
  await fs.mkdir(to, { recursive: true });
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

async function loadPublished(collectionKey: string): Promise<Post[]> {
  const dir = path.join(CONTENT_ROOT, "content", collectionKey);
  let names: string[];
  try {
    names = await fs.readdir(dir);
  } catch {
    return []; // missing collection folder → treated as empty (spec §16)
  }
  const posts: Post[] = [];
  for (const name of names) {
    if (!/\.mdx?$/.test(name)) continue;
    const raw = await fs.readFile(path.join(dir, name), "utf8");
    const post = parsePost(collectionKey, `content/${collectionKey}/${name}`, raw, "");
    if (post.frontmatter.draft) continue; // drafts never reach the public site
    posts.push(post);
  }
  posts.sort((a, b) => (a.frontmatter.date < b.frontmatter.date ? 1 : -1));
  return posts;
}

async function main() {
  const start = Date.now();
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });

  const allPublished: Post[] = [];
  let pages = 0;

  for (const c of COLLECTIONS) {
    const posts = await loadPublished(c.key);
    for (const post of posts) {
      await write(path.join(c.path, post.slug, "index.html"), renderPostPage(post));
      pages++;
    }
    await write(path.join(c.path, "index.html"), renderListingPage(c, posts));
    await write(path.join(c.path, "feed.xml"), buildFeed(c, posts));
    pages += 2;
    allPublished.push(...posts);
    console.log(`  ${c.path.padEnd(14)} ${posts.length} post(s)`);
  }

  // Site-wide assets
  await write("sitemap.xml", buildSitemap(allPublished));
  await write("robots.txt", buildRobots());
  await write("404.html", render404Page());

  // Pass the customer's static files (uploaded media, etc.) through untouched.
  await copyDir(path.join(CONTENT_ROOT, "assets"), path.join(DIST, "assets"));

  const secs = ((Date.now() - start) / 1000).toFixed(2);
  console.log(
    `\n✓ Generated ${pages} pages + sitemap/robots/feeds for "${siteConfig.brandName}" → ${DIST}/ in ${secs}s`,
  );
}

main().catch((err) => {
  console.error("Generation failed:", err);
  process.exit(1);
});
