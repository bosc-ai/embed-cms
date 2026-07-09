import type { Faq, Frontmatter } from "./posts";

/** Coerce a loosely-typed JSON frontmatter payload (from the editor) into a
 *  well-formed Frontmatter. Shared by the save and preview API routes. */
export function coerceFrontmatter(raw: unknown): Frontmatter {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : undefined);
  const arr = (v: unknown): string[] | undefined =>
    Array.isArray(v)
      ? v.map(String).map((s) => s.trim()).filter(Boolean)
      : typeof v === "string"
        ? v.split(",").map((s) => s.trim()).filter(Boolean)
        : undefined;
  const faq: Faq[] | undefined = Array.isArray(o.faq)
    ? (o.faq as unknown[])
        .map((f) => {
          const x = (f ?? {}) as Record<string, unknown>;
          return { q: String(x.q ?? "").trim(), a: String(x.a ?? "").trim() };
        })
        .filter((f) => f.q && f.a)
    : undefined;

  return {
    title: str(o.title) ?? "",
    description: str(o.description) ?? "",
    date: str(o.date) ?? "",
    metaTitle: str(o.metaTitle),
    slug: str(o.slug),
    canonical: str(o.canonical),
    keywords: str(o.keywords),
    noindex: o.noindex === true,
    cover: str(o.cover),
    coverAlt: str(o.coverAlt),
    category: str(o.category),
    tags: arr(o.tags),
    author: str(o.author),
    faq,
  };
}
