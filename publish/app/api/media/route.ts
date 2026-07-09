import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listUploads } from "@/lib/media";

export const runtime = "nodejs";

// GET /api/media — the media library grid. Session-gated.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const media = await listUploads();
  return NextResponse.json({ media });
}
