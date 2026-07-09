import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deletePost } from "@/lib/mutations";
import { StoreError } from "@/lib/store";

export const runtime = "nodejs";

// POST /api/posts/delete — delete a post (a commit; recoverable via Git history).
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const collection = String(raw.collection ?? "");
  const path = String(raw.path ?? "");
  const sha = String(raw.sha ?? "");
  if (!path || !sha) return NextResponse.json({ error: "Missing post reference." }, { status: 400 });
  // Writers only ever touch content/** — reject any other (or traversal) path.
  if (!path.startsWith("content/") || path.includes("..")) {
    return NextResponse.json({ error: "Invalid post reference." }, { status: 400 });
  }

  try {
    await deletePost({ collection, path, sha }, user);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof StoreError) return NextResponse.json({ error: e.message }, { status: 502 });
    console.error("[api/posts/delete] unexpected error:", e);
    return NextResponse.json({ error: "Could not delete the post." }, { status: 500 });
  }
}
