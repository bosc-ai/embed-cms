import type { MethodKey, SiteStack } from "./methods";

export type StackDetection = {
  stack: SiteStack;
  recommended: MethodKey;
  signals: string[];
};

/**
 * Best-effort guess of a site's stack from its response headers + HTML, and the
 * integration method that fits it. Pure + deterministic so it's easy to reason
 * about. Order matters — most specific signatures first.
 */
export function detectStack(
  headersLower: Record<string, string>,
  html: string
): StackDetection {
  const b = html.toLowerCase();
  const hdr = (k: string) => headersLower[k] ?? "";
  const has = (s: string) => b.includes(s);

  const extra: string[] = [];
  if (has("tailwind")) extra.push("Tailwind CSS");

  const result = (stack: SiteStack, recommended: MethodKey, signal: string): StackDetection => ({
    stack,
    recommended,
    signals: [signal, ...extra],
  });

  // No-code / CMS platforms → JS widget (they can only paste a snippet).
  if (has("wp-content") || has("wp-includes") || has('content="wordpress'))
    return result("wordpress", "widget", "WordPress markup detected");
  if (hdr("x-shopify-stage") || has("cdn.shopify.com") || has("shopify.theme"))
    return result("shopify", "widget", "Shopify detected");
  if (has("static1.squarespace.com") || has("squarespace.com"))
    return result("squarespace", "widget", "Squarespace detected");
  if (has("assets.website-files.com") || has("data-wf-page") || has(".webflow.io"))
    return result("webflow", "widget", "Webflow detected");
  if (hdr("x-wix-request-id") || has("static.wixstatic.com") || has("_wixcssimports"))
    return result("wix", "widget", "Wix detected");

  // Frameworks with a build step → reverse proxy (best SEO, no page code).
  if (has("__next_data__") || has("/_next/") || hdr("x-powered-by").includes("next"))
    return result("nextjs", "proxy", "Next.js detected");
  if (has("___gatsby") || has("/page-data/"))
    return result("gatsby", "proxy", "Gatsby detected");
  if (has("data-astro-") || has("astro-island"))
    return result("astro", "proxy", "Astro detected");

  // Generic React SPA (client-rendered) → widget fits best.
  if (has("data-reactroot") || (has('id="root"') && has("react")))
    return result("react", "widget", "React single-page app detected");

  // Plain static HTML.
  if (b.includes("<!doctype html") || b.includes("<html"))
    return result("html", "widget", "Static HTML page");

  return { stack: "unknown", recommended: "widget", signals: extra };
}
