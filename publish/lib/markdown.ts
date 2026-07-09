// Server/build-only module (uses Node libs). Imported by the shared renderer,
// which runs in Next server components AND in the standalone generator script —
// so no "server-only" guard here (it would throw outside Next's server bundle).
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

marked.setOptions({ gfm: true, breaks: true });

const ALLOWED_TAGS = sanitizeHtml.defaults.allowedTags.concat([
  "img",
  "h1",
  "h2",
  "figure",
  "figcaption",
  "iframe", // video embeds — locked to trusted hosts below
]);

/**
 * Convert Markdown to sanitized HTML. Content is author-supplied, so scripts,
 * event handlers, and other dangerous markup are stripped before this HTML ever
 * reaches a visitor. Used by the shared renderer, so preview and live match.
 */
export function renderMarkdown(md: string): string {
  const rawHtml = marked.parse(md ?? "", { async: false }) as string;
  return sanitizeHtml(rawHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      iframe: ["src", "width", "height", "frameborder", "allow", "allowfullscreen", "title", "loading"],
      "*": ["class", "id"],
    },
    allowedSchemes: ["http", "https", "mailto", "data"],
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: attribs.loading || "lazy" },
      }),
    },
  });
}
