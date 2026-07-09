// Client-only richtext bridge. The editor is WYSIWYG (contentEditable HTML), but
// storage stays clean Markdown — so we convert HTML→Markdown on save and
// Markdown→HTML on load. Runs in the browser only (turndown needs the DOM).
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { marked } from "marked";

marked.setOptions({ gfm: true, breaks: true });

let service: TurndownService | null = null;
function td(): TurndownService {
  if (!service) {
    service = new TurndownService({
      headingStyle: "atx",
      codeBlockStyle: "fenced",
      bulletListMarker: "-",
      emDelimiter: "*",
      hr: "---",
    });
    service.use(gfm);
    service.keep(["iframe"]); // preserve video embeds as raw HTML in the Markdown
  }
  return service;
}

export function htmlToMarkdown(html: string): string {
  const md = td().turndown(html || "").trim();
  return md ? md + "\n" : "";
}

export function markdownToHtml(md: string): string {
  return marked.parse(md || "", { async: false }) as string;
}

/** Normalize pasted (Word/Google Docs) HTML by round-tripping through Markdown —
 *  strips mso styles, junk spans, classes, and inline styles for free. */
export function cleanPastedHtml(html: string): string {
  return markdownToHtml(htmlToMarkdown(html));
}

/** Heuristic: does this body already contain block HTML (vs raw Markdown)? */
export function looksLikeHtml(s: string): boolean {
  return /<(p|h[1-6]|ul|ol|li|blockquote|pre|table|img|figure|div|iframe|strong|em)\b/i.test(s);
}

/** Extract a YouTube video id from common URL shapes. */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
}
