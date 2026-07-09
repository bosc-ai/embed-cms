import { getSessionUser } from "@/lib/auth";
import { getCollection } from "@/lib/config";
import { loadPost } from "@/lib/content";
import { renderPostPage } from "@/lib/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /preview/{collection}/{slug} — the saved post rendered by the production
 * renderer (byte-identical to live), served with a PREVIEW banner and noindex.
 * Session-gated: previews are for signed-in writers only.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ collection: string; slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return new Response("Not signed in", { status: 401 });

  const { collection, slug } = await params;
  if (!getCollection(collection)) return new Response("Not found", { status: 404 });

  const post = await loadPost(collection, slug);
  if (!post) return new Response("Not found", { status: 404 });

  const html = renderPostPage(post, { preview: true });
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "no-store",
    },
  });
}
