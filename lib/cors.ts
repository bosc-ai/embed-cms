import { NextResponse } from "next/server";

// The public content API is consumed cross-origin by the embed script running
// on customers' own websites, so it must be readable from any origin.
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function corsJson(
  data: unknown,
  init?: { status?: number; cache?: boolean }
) {
  const headers: Record<string, string> = { ...CORS_HEADERS };
  if (init?.cache) {
    headers["Cache-Control"] =
      "public, s-maxage=60, stale-while-revalidate=300";
  }
  return NextResponse.json(data, { status: init?.status ?? 200, headers });
}

export function corsPreflight() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
