import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { savePost, ValidationError, DuplicateError, type SaveInput } from "@/lib/mutations";
import { StaleWriteError, StoreError } from "@/lib/store";
import { coerceFrontmatter } from "@/lib/frontmatter-input";

export const runtime = "nodejs";

// POST /api/posts — create / update / rename a post (a commit). Session-gated.
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const input: SaveInput = {
    collection: String(raw.collection ?? ""),
    publish: raw.publish === true,
    body: typeof raw.body === "string" ? raw.body : "",
    frontmatter: coerceFrontmatter(raw.frontmatter),
    original: coerceOriginal(raw.original),
  };

  try {
    const result = await savePost(input, user);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return errorResponse(e);
  }
}

function coerceOriginal(raw: unknown): SaveInput["original"] {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (
    typeof o.path === "string" &&
    typeof o.sha === "string" &&
    typeof o.collection === "string" &&
    o.path.startsWith("content/") &&
    !o.path.includes("..")
  ) {
    return { collection: o.collection, path: o.path, sha: o.sha };
  }
  return null;
}

function errorResponse(e: unknown) {
  if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
  if (e instanceof DuplicateError) return NextResponse.json({ error: e.message, code: "duplicate" }, { status: 409 });
  if (e instanceof StaleWriteError) return NextResponse.json({ error: e.message, code: "stale" }, { status: 409 });
  if (e instanceof StoreError) return NextResponse.json({ error: e.message }, { status: 502 });
  console.error("[api/posts] unexpected error:", e);
  return NextResponse.json({ error: "Something went wrong saving your post." }, { status: 500 });
}
