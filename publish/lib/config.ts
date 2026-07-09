/**
 * Single source of truth for the whole product.
 *
 * The spec (§5.1) is emphatic: the set of collections must be defined in exactly
 * ONE place and consumed everywhere — build/generator, admin UI, and every API.
 * A generator that knows about fewer collections than the admin silently drops
 * published pages. `assertCollections()` runs at import time to make that class
 * of bug impossible.
 */

export type SchemaType = "Article" | "BlogPosting" | "TechArticle" | "HowTo" | "Report";

export type Collection = {
  /** Folder name under content/ and the identifier used everywhere. */
  key: string;
  /** URL segment, e.g. "blog" → /blog and /blog/{slug}. */
  path: string;
  /** Human label shown in the admin and on listing pages. */
  title: string;
  /** One-line description for the listing page header. */
  lede: string;
  /** Structured-data hint so JSON-LD varies sensibly per section. */
  schemaType: SchemaType;
};

// DECISION: keys are kebab-case and double as content/ folder names, so a post
// path is always content/{key}/{YYYY-MM-DD-slug}.md and the URL is /{path}/{slug}.
export const COLLECTIONS = [
  { key: "blog", path: "blog", title: "Blog", lede: "News, updates, and guides.", schemaType: "BlogPosting" },
  { key: "articles", path: "articles", title: "Articles", lede: "Long-form, evergreen writing.", schemaType: "Article" },
  { key: "resources", path: "resources", title: "Resources", lede: "Guides, downloads, and tools.", schemaType: "TechArticle" },
  { key: "case-studies", path: "case-studies", title: "Case Studies", lede: "Customer stories and results.", schemaType: "Article" },
  { key: "help", path: "help", title: "Help Center", lede: "Support answers and how-tos.", schemaType: "HowTo" },
] as const satisfies readonly Collection[];

export type CollectionKey = (typeof COLLECTIONS)[number]["key"];

export const COLLECTION_KEYS: readonly string[] = COLLECTIONS.map((c) => c.key);

export function getCollection(key: string): Collection | undefined {
  return COLLECTIONS.find((c) => c.key === key);
}

export function isCollectionKey(key: string): boolean {
  return COLLECTION_KEYS.includes(key);
}

/** Runs at import time — a startup assertion that guards the SSOT invariant. */
export function assertCollections(): void {
  const keys = new Set<string>();
  const paths = new Set<string>();
  for (const c of COLLECTIONS) {
    if (!c.key || !c.path || !c.title) {
      throw new Error(`[config] collection is missing required fields: ${JSON.stringify(c)}`);
    }
    if (!/^[a-z0-9-]+$/.test(c.key)) {
      throw new Error(`[config] collection key must be kebab-case: "${c.key}"`);
    }
    if (keys.has(c.key)) throw new Error(`[config] duplicate collection key: "${c.key}"`);
    if (paths.has(c.path)) throw new Error(`[config] duplicate collection path: "${c.path}"`);
    keys.add(c.key);
    paths.add(c.path);
  }
}

assertCollections();

/** Site identity, read once from the environment (installer-configured). */
export const siteConfig = {
  siteUrl: (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, ""),
  brandName: process.env.BRAND_NAME || "My Website",
  defaultOgImage: process.env.DEFAULT_OG_IMAGE || "",
};

/** True when a real Git content store is configured; otherwise dev uses the FS store. */
export function usingGitStore(): boolean {
  return Boolean(process.env.REPO_TOKEN && process.env.REPO_OWNER && process.env.REPO_NAME);
}

/** Whether the optional analytics store is wired up. */
export function analyticsEnabled(): boolean {
  return Boolean(process.env.KV_URL && process.env.KV_TOKEN);
}
