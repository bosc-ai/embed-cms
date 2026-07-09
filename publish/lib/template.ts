import { readFileSync } from "fs";
import path from "path";
import { COLLECTIONS, siteConfig } from "./config";

/**
 * The site template — how every published page is wrapped so it looks native to
 * the customer's own site (spec §2, §8, §10). The INSTALLER edits the HTML
 * partials in `site-template/` (header.html, footer.html, head.html); the
 * renderer reads them and every published page updates at once. Tokens
 * {{BRAND}} {{SITE_URL}} {{NAV}} {{YEAR}} are filled in automatically.
 */
export type SiteTemplate = {
  headExtra: string;
  header: string;
  footer: string;
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function fillTokens(html: string): string {
  const nav = COLLECTIONS.map((c) => `<a href="/${c.path}">${esc(c.title)}</a>`).join("");
  return html
    .split("{{BRAND}}").join(esc(siteConfig.brandName))
    .split("{{SITE_URL}}").join(esc(siteConfig.siteUrl))
    .split("{{YEAR}}").join(String(new Date().getFullYear()))
    .split("{{NAV}}").join(nav);
}

function readPartial(name: string): string | null {
  try {
    const raw = readFileSync(path.join(process.cwd(), "site-template", name), "utf8").trim();
    return raw || null;
  } catch {
    return null;
  }
}

// Fallbacks if a partial is missing — clean, brand-neutral chrome out of the box.
const DEFAULT_HEADER = `<header class="pb-site-header"><div class="pb-wrap">
  <a class="pb-brand" href="/">{{BRAND}}</a>
  <nav class="pb-nav">{{NAV}}</nav>
</div></header>`;
const DEFAULT_FOOTER = `<footer class="pb-site-footer"><div class="pb-wrap">
  <span>© {{YEAR}} {{BRAND}}</span>
</div></footer>`;

let cached: SiteTemplate | null = null;

export function siteTemplate(): SiteTemplate {
  if (!cached) {
    cached = {
      headExtra: fillTokens(readPartial("head.html") ?? ""),
      header: fillTokens(readPartial("header.html") ?? DEFAULT_HEADER),
      footer: fillTokens(readPartial("footer.html") ?? DEFAULT_FOOTER),
    };
  }
  return cached;
}
