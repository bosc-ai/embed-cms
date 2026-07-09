import { getStore } from "@/lib/store";

export const runtime = "nodejs";

const TYPE_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
};

/**
 * GET /assets/uploads/* — serves uploaded media from the content store so images
 * resolve in the admin, editor, and preview during development. In production the
 * generator copies assets into the static output and the CDN serves them; this
 * route is the live-admin fallback. Public: these are public content images.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const rel = "assets/uploads/" + path.map((p) => p.replace(/[^A-Za-z0-9._-]/g, "")).join("/");

  const buf = await (await getStore()).readBinary(rel);
  if (!buf) return new Response("Not found", { status: 404 });

  const ext = (rel.split(".").pop() || "").toLowerCase();
  return new Response(new Uint8Array(buf), {
    headers: {
      "content-type": TYPE_BY_EXT[ext] || "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
