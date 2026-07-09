import { getSessionUser } from "@/lib/auth";
import { getCollection } from "@/lib/config";
import { renderPostPage } from "@/lib/render";
import { buildFileName, contentDir, parsePost, serializePost, slugify, todayISO } from "@/lib/posts";
import { coerceFrontmatter } from "@/lib/frontmatter-input";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/preview — render the CURRENT editor state (including unsaved edits)
 * through the production renderer, with no commit. Returned HTML carries the
 * PREVIEW banner and noindex, so it's pixel-identical to what publishing produces.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return htmlPage("Not signed in", 401);

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return htmlPage("Invalid preview request.");
  }

  const collection = String(raw.collection ?? "");
  if (!getCollection(collection)) return htmlPage("Unknown section.");

  const fm = coerceFrontmatter(raw.frontmatter);
  fm.title = fm.title || "Untitled";
  fm.date = /^\d{4}-\d{2}-\d{2}$/.test(fm.date || "") ? fm.date : todayISO();
  const body = typeof raw.body === "string" ? raw.body : "";

  const slug = fm.slug ? slugify(fm.slug) : slugify(fm.title) || "preview";
  const rawFile = serializePost(fm, body);
  const post = parsePost(collection, `${contentDir(collection)}/${buildFileName(fm.date, slug)}`, rawFile, "");

  const html = renderPostPage(post, { preview: true });
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "no-store",
    },
  });
}

function htmlPage(message: string, status = 200): Response {
  return new Response(
    `<!doctype html><meta charset="utf-8"><body style="font:15px system-ui;padding:40px;color:#334155"><h1 style="font-size:20px">Preview unavailable</h1><p>${message}</p></body>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}
