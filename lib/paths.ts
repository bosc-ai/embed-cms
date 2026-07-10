// Client-safe helpers (no server-only imports) shared by the dashboard UI and
// server components.

/**
 * The path a customer serves their blog from, derived from their Public blog
 * URL. e.g. "https://www.site.com/knowledge-hub" -> "/knowledge-hub".
 * Falls back to "/blog" when nothing is set. Always leading-slash, no trailing.
 */
export function blogPathFromUrl(blogBaseUrl?: string | null): string {
  const raw = (blogBaseUrl ?? "").trim();
  if (!raw) return "/blog";

  let path = raw;
  try {
    // Absolute URL — take its pathname.
    path = new URL(raw).pathname;
  } catch {
    // Not a full URL: maybe a bare path ("/knowledge-hub") or "host/path".
    path = raw.replace(/^https?:\/\/[^/]+/i, "");
    if (!path.startsWith("/")) {
      const slash = path.indexOf("/");
      path = slash === -1 ? "" : path.slice(slash);
    }
  }

  path = path.replace(/\/+$/, ""); // drop trailing slash(es)
  return path && path !== "/" ? path : "/blog";
}

/** A readable route-folder label for the path, e.g. "/knowledge-hub". */
export function blogRouteFolder(blogBaseUrl?: string | null): string {
  return blogPathFromUrl(blogBaseUrl);
}
