// Verifies buildSiteExport produces a valid, self-contained ZIP.
// Run: node --conditions=react-server --import tsx test/export-test.ts
import { writeFileSync } from "fs";
import JSZip from "jszip";
import { PrismaClient } from "@prisma/client";
import { buildSiteExport } from "../lib/export";

const prisma = new PrismaClient();
let pass = 0,
  fail = 0;
const check = (name: string, cond: boolean, extra = "") =>
  cond ? (pass++, console.log(`  ✅ ${name}`)) : (fail++, console.log(`  ❌ ${name} ${extra}`));

async function run() {
  console.log("\n=== Static export test ===\n");
  const site = await prisma.site.findUnique({ where: { publicKey: "pub_demo" } });
  if (!site) throw new Error("demo site not found");

  const result = await buildSiteExport(site.id, site.userId);
  check("returns a result", !!result);
  if (!result) return finish();

  check("filename ends with -export.zip", result.filename.endsWith("-export.zip"), result.filename);
  check("buffer is non-empty", result.buffer.length > 500, `${result.buffer.length} bytes`);

  const zip = await JSZip.loadAsync(result.buffer);
  const names = Object.keys(zip.files);
  check("has index.html", names.includes("index.html"));
  check("has README.txt", names.includes("README.txt"));
  check("has feed.xml", names.includes("feed.xml"));
  check("has sitemap.xml", names.includes("sitemap.xml"));
  check("has data.json", names.includes("data.json"));

  const postPages = names.filter((n) => n.startsWith("posts/") && n.endsWith(".html"));
  const postMd = names.filter((n) => n.startsWith("posts/") && n.endsWith(".md"));
  check("3 published post HTML pages", postPages.length === 3, `got ${postPages.length}`);
  check("3 markdown sources", postMd.length === 3, `got ${postMd.length}`);

  const images = names.filter((n) => n.startsWith("images/") && !zip.files[n].dir);
  check("bundled at least 1 image offline", images.length >= 1, `got ${images.length}`);

  const index = await zip.file("index.html")!.async("string");
  check("index links to a post page", /href="posts\/.+\.html"/.test(index));
  check("index references local images", index.includes('images/'), "");

  const welcome = await zip.file("posts/welcome-to-our-blog.html")!.async("string");
  check("post page has <h1 class=title", welcome.includes('class="title"'));
  check("post page has SEO description meta", welcome.includes('name="description"'));
  check("post page localized cover image", welcome.includes("../images/"));
  check("post page excludes scheduled post", !names.includes("posts/upcoming-product-launch.html"));
  check("post page excludes draft post", !names.includes("posts/getting-started-guide.html"));

  const data = JSON.parse(await zip.file("data.json")!.async("string"));
  check("data.json includes ALL posts (incl draft)", data.posts.length === 5, `got ${data.posts.length}`);

  writeFileSync("/tmp/site-export.zip", result.buffer);
  console.log("\n  (wrote /tmp/site-export.zip)");
  finish();
}

function finish() {
  console.log(`\n=== ${pass} passed, ${fail} failed ===\n`);
  prisma.$disconnect();
  process.exit(fail ? 1 : 0);
}

run().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
