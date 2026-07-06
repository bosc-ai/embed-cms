import { NextResponse, type NextRequest } from "next/server";

// Hosts that belong to the platform itself (dashboard, API, marketing site).
// Any OTHER host reaching the app is a customer's connected domain, whose
// traffic we serve as their hosted blog via /hosted/[domain].
function isOwnHost(host: string): boolean {
  return (
    host === "cms.serves.in" ||
    host === "serves.in" ||
    host === "localhost" ||
    host.endsWith(".vercel.app")
  );
}

export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  if (!host || isOwnHost(host)) return NextResponse.next();

  // Custom domain → serve that site's hosted blog. The page resolves the site
  // by its customDomain; links inside are root-relative so URLs stay clean.
  const { pathname, search } = req.nextUrl;
  const url = req.nextUrl.clone();
  url.pathname = `/hosted/${host}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip Next internals, the API, and any file with an extension (assets,
  // embed.js, icon.svg, etc.) so only page navigations are host-routed.
  matcher: ["/((?!_next/|api/|.*\\.[\\w]+$).*)"],
};
