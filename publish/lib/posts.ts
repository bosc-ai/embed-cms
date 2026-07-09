import matter from "gray-matter";
import { getCollection } from "./config";

/**
 * The post/frontmatter model (spec §5.2). One post = one Markdown file with
 * structured frontmatter. Filenames are `YYYY-MM-DD-slug.md`; the URL is
 * `/{collection.path}/{slug}`. Everything reads and writes through here so the
 * on-disk shape has exactly one definition.
 */

export type Faq = { q: string; a: string };

export type Frontmatter = {
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  metaTitle?: string;
  slug?: string;
  canonical?: string;
  keywords?: string;
  noindex?: boolean;
  cover?: string;
  coverAlt?: string;
  category?: string;
  tags?: string[];
  author?: string;
  readTime?: number;
  faq?: Faq[];
  updated?: string;
  draft?: boolean;
};

export type Post = {
  collection: string;
  filePath: string; // content/{collection}/{fileName}
  fileName: string; // YYYY-MM-DD-slug.md
  slug: string;
  url: string; // /{path}/{slug}
  frontmatter: Frontmatter;
  body: string;
  sha: string;
  readTime: number;
  wordCount: number;
  /** Set when the file's frontmatter couldn't be parsed — list it, flag for repair. */
  error?: string;
};

const FILENAME_RE = /^(\d{4}-\d{2}-\d{2})-(.+)\.mdx?$/;

export function contentDir(collectionKey: string): string {
  return `content/${collectionKey}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function todayISO(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function buildFileName(date: string, slug: string): string {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO();
  return `${d}-${slugify(slug) || "post"}.md`;
}

export function parseFileName(fileName: string): { date: string; slug: string } | null {
  const m = FILENAME_RE.exec(fileName);
  if (!m) return null;
  return { date: m[1], slug: m[2] };
}

export function wordCount(body: string): number {
  const text = stripMarkdown(body).trim();
  return text ? text.split(/\s+/).length : 0;
}

export function readTimeMinutes(body: string): number {
  return Math.max(1, Math.round(wordCount(body) / 200));
}

function stripMarkdown(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[#>*_~-]/g, " ");
}

export function postUrl(collectionKey: string, slug: string): string {
  const c = getCollection(collectionKey);
  const seg = c?.path ?? collectionKey;
  return `/${seg}/${slug}`;
}

/** The slug that owns the URL: an explicit frontmatter slug wins, else the filename's. */
export function resolveSlug(fm: Frontmatter, fileName: string): string {
  if (fm.slug) return slugify(fm.slug);
  const parsed = parseFileName(fileName);
  return parsed ? parsed.slug : slugify(fileName.replace(/\.mdx?$/, ""));
}

/** Coerce loosely-typed YAML into a well-formed Frontmatter, filling sane defaults. */
export function normalizeFrontmatter(data: Record<string, unknown>, fileName: string): Frontmatter {
  const parsed = parseFileName(fileName);
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const bool = (v: unknown) => (typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : undefined);

  const tags = Array.isArray(data.tags)
    ? data.tags.map(String).map((t) => t.trim()).filter(Boolean)
    : typeof data.tags === "string"
      ? data.tags.split(",").map((t) => t.trim()).filter(Boolean)
      : undefined;

  const faq = Array.isArray(data.faq)
    ? (data.faq as unknown[])
        .map((f) => {
          const o = (f ?? {}) as Record<string, unknown>;
          return { q: String(o.q ?? "").trim(), a: String(o.a ?? "").trim() };
        })
        .filter((f) => f.q && f.a)
    : undefined;

  const dateStr =
    str(data.date) && /^\d{4}-\d{2}-\d{2}/.test(str(data.date)!)
      ? str(data.date)!.slice(0, 10)
      : (parsed?.date ?? todayISO());

  return {
    title: str(data.title) || (parsed?.slug ? deSlug(parsed.slug) : "Untitled"),
    description: str(data.description) || "",
    date: dateStr,
    metaTitle: str(data.metaTitle),
    slug: str(data.slug) ? slugify(str(data.slug)!) : undefined,
    canonical: str(data.canonical),
    keywords: str(data.keywords),
    noindex: bool(data.noindex),
    cover: str(data.cover),
    coverAlt: str(data.coverAlt),
    category: str(data.category),
    tags,
    author: str(data.author),
    readTime: typeof data.readTime === "number" ? data.readTime : undefined,
    faq,
    updated: str(data.updated),
    draft: bool(data.draft) ?? false,
  };
}

function deSlug(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Parse a raw file into a Post. Never throws — malformed files degrade gracefully. */
export function parsePost(collectionKey: string, filePath: string, raw: string, sha: string): Post {
  const fileName = filePath.split("/").pop() || filePath;
  let fm: Frontmatter;
  let body = "";
  let error: string | undefined;
  try {
    const g = matter(raw);
    fm = normalizeFrontmatter(g.data as Record<string, unknown>, fileName);
    body = g.content;
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not parse frontmatter";
    fm = normalizeFrontmatter({}, fileName);
    body = raw;
  }
  const slug = resolveSlug(fm, fileName);
  return {
    collection: collectionKey,
    filePath,
    fileName,
    slug,
    url: postUrl(collectionKey, slug),
    frontmatter: fm,
    body,
    sha,
    readTime: fm.readTime ?? readTimeMinutes(body),
    wordCount: wordCount(body),
    error,
  };
}

/** Serialize frontmatter + body back to a Markdown file string. */
export function serializePost(fm: Frontmatter, body: string): string {
  // Drop undefined/empty values so files stay clean and diffs stay small.
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fm)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    data[k] = v;
  }
  return matter.stringify(body ?? "", data);
}

/** Validate before writing. Returns a list of human error messages (empty = ok). */
export function validateFrontmatter(fm: Partial<Frontmatter>): string[] {
  const errors: string[] = [];
  if (!fm.title || !fm.title.trim()) errors.push("A title is required.");
  if (!fm.date || !/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) errors.push("A valid date (YYYY-MM-DD) is required.");
  return errors;
}
