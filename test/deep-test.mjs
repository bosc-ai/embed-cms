// Deep end-to-end test of the public API, feeds, upload auth, and sanitization.
// Usage: BASE=http://localhost:3005 node test/deep-test.mjs
import { PrismaClient } from "@prisma/client";

const BASE = process.env.BASE || "http://localhost:3005";
const KEY = "pub_demo";
const prisma = new PrismaClient();

let pass = 0;
let fail = 0;
function check(name, cond, extra = "") {
  if (cond) {
    pass++;
    console.log(`  ✅ ${name}`);
  } else {
    fail++;
    console.log(`  ❌ ${name}${extra ? "  — " + extra : ""}`);
  }
}
const j = (r) => r.json();

async function run() {
  console.log(`\n=== Deep test against ${BASE} ===\n`);

  // 1. List — scheduling + draft gate
  console.log("List & gating");
  const list = await fetch(`${BASE}/api/v1/posts?site=${KEY}`).then(j);
  const slugs = list.posts.map((p) => p.slug);
  check("returns exactly 3 live posts", list.total === 3, `total=${list.total}`);
  check("excludes scheduled (future) post", !slugs.includes("upcoming-product-launch"));
  check("excludes draft post", !slugs.includes("getting-started-guide"));
  check("includes welcome post", slugs.includes("welcome-to-our-blog"));

  // 2. Enriched fields
  console.log("\nEnriched fields");
  const first = list.posts[0];
  check("post has author", first.author === "Demo User", `author=${first.author}`);
  check("post has readingTime", typeof first.readingTime === "number" && first.readingTime >= 1);
  check("post has tags array", Array.isArray(first.tags));
  check("site theme color present", list.site.themeColor === "#4f46e5");

  // 3. Filters
  console.log("\nFilters & search");
  const byType = await fetch(`${BASE}/api/v1/posts?site=${KEY}&type=case-study`).then(j);
  check("type filter → 1 case study", byType.total === 1 && byType.posts[0].type === "case-study");
  const byTag = await fetch(`${BASE}/api/v1/posts?site=${KEY}&tag=seo`).then(j);
  check("tag filter (seo) → 1 post", byTag.total === 1 && byTag.posts[0].slug === "5-content-trends-2026");
  const bySearch = await fetch(`${BASE}/api/v1/posts?site=${KEY}&q=acme`).then(j);
  check("search (acme) → finds case study", bySearch.posts.some((p) => p.slug === "how-acme-scaled-to-1m-users"));

  // 4. Pagination
  console.log("\nPagination");
  const p1 = await fetch(`${BASE}/api/v1/posts?site=${KEY}&limit=2&page=1`).then(j);
  check("page 1 limit 2 → 2 posts, hasMore", p1.posts.length === 2 && p1.hasMore === true);
  const p2 = await fetch(`${BASE}/api/v1/posts?site=${KEY}&limit=2&page=2`).then(j);
  check("page 2 → 1 post, no more", p2.posts.length === 1 && p2.hasMore === false);

  // 5. Single post + SEO
  console.log("\nSingle post & SEO");
  const single = await fetch(`${BASE}/api/v1/posts/welcome-to-our-blog?site=${KEY}`).then(j);
  check("single returns contentHtml", typeof single.post.contentHtml === "string" && single.post.contentHtml.includes("<h1"));
  check("single returns seo.title", !!single.post.seo?.title);
  check("single returns seo.description", !!single.post.seo?.description);
  const sched = await fetch(`${BASE}/api/v1/posts/upcoming-product-launch?site=${KEY}`);
  check("scheduled single → 404", sched.status === 404);
  const draft = await fetch(`${BASE}/api/v1/posts/getting-started-guide?site=${KEY}`);
  check("draft single → 404", draft.status === 404);

  // 6. Errors / CORS
  console.log("\nErrors & CORS");
  const bad = await fetch(`${BASE}/api/v1/posts?site=nope`);
  check("bad site key → 404", bad.status === 404);
  const noKey = await fetch(`${BASE}/api/v1/posts`);
  check("missing key → 400", noKey.status === 400);
  const cors = await fetch(`${BASE}/api/v1/posts?site=${KEY}`);
  check("CORS allow-origin: *", cors.headers.get("access-control-allow-origin") === "*");

  // 7. Feeds
  console.log("\nFeeds");
  const rss = await fetch(`${BASE}/api/v1/feeds/rss?site=${KEY}`);
  const rssBody = await rss.text();
  check("RSS 200 + rss content-type", rss.ok && (rss.headers.get("content-type") || "").includes("rss"));
  check("RSS links to customer domain", rssBody.includes("https://www.acme.com/resources?post="));
  check("RSS excludes scheduled post", !rssBody.includes("upcoming-product-launch"));
  const sm = await fetch(`${BASE}/api/v1/feeds/sitemap?site=${KEY}`);
  const smBody = await sm.text();
  check("sitemap 200 + xml", sm.ok && smBody.includes("<urlset"));
  check("sitemap has post URL", smBody.includes("<loc>https://www.acme.com/resources?post="));

  // 8. Upload auth
  console.log("\nUpload security");
  const up = await fetch(`${BASE}/api/uploads`, { method: "POST" });
  check("upload without auth → 401", up.status === 401);

  // 9. XSS sanitization (live fixture)
  console.log("\nSanitization");
  const site = await prisma.site.findUnique({ where: { publicKey: KEY } });
  await prisma.post.upsert({
    where: { siteId_slug: { siteId: site.id, slug: "xss-test" } },
    update: {},
    create: {
      siteId: site.id,
      title: "XSS test",
      slug: "xss-test",
      status: "published",
      publishedAt: new Date(Date.now() - 1000),
      content:
        "Hello <script>alert('xss')</script> [click](javascript:alert(1)) <img src=x onerror=alert(2)>",
    },
  });
  const xss = await fetch(`${BASE}/api/v1/posts/xss-test?site=${KEY}`).then(j);
  const html = xss.post.contentHtml;
  check("strips <script>", !/<script/i.test(html), html.slice(0, 80));
  check("strips javascript: URLs", !/javascript:/i.test(html));
  check("strips onerror handler", !/onerror/i.test(html));
  await prisma.post.delete({ where: { siteId_slug: { siteId: site.id, slug: "xss-test" } } });

  console.log(`\n=== ${pass} passed, ${fail} failed ===\n`);
  await prisma.$disconnect();
  process.exit(fail ? 1 : 0);
}

run().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
