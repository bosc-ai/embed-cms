/** Estimated reading time in minutes (~200 wpm). */
export function readingTimeMinutes(content: string | null): number {
  const text = (content ?? "").trim();
  const words = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.round(words / 200));
}

/** Parse a comma-separated tag string into a clean array. */
export function tagsToArray(tags: string | null): string[] {
  if (!tags) return [];
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export type FaqEntry = {
  q: string;
  a: string;
};

/** Parse saved FAQ JSON into complete, trimmed question/answer pairs. */
export function parseFaqs(faqs: string | null): FaqEntry[] {
  if (!faqs) return [];

  try {
    const parsed = JSON.parse(faqs);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((faq) => ({
        q: typeof faq?.q === "string" ? faq.q.trim() : "",
        a: typeof faq?.a === "string" ? faq.a.trim() : "",
      }))
      .filter((faq) => faq.q && faq.a);
  } catch {
    return [];
  }
}

/** Escape text for safe inclusion in XML (RSS / sitemap). */
export function escapeXml(s: string): string {
  return (s ?? "").replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "&": return "&amp;";
      case "'": return "&apos;";
      default: return "&quot;";
    }
  });
}

/**
 * Build the public URL of a post on the customer's own site:
 *   https://{domain}{contentPath}?post={slug}
 * Returns null when the site has no domain configured.
 */
export function postPublicUrl(
  domain: string | null,
  contentPath: string,
  slug: string
): string | null {
  if (!domain) return null;
  const host = domain.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  let path = contentPath || "/";
  if (!path.startsWith("/")) path = "/" + path;
  const sep = path.includes("?") ? "&" : "?";
  return `https://${host}${path}${sep}post=${encodeURIComponent(slug)}`;
}
