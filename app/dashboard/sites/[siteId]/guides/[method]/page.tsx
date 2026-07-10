import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAccount } from "@/lib/account";
import { prisma } from "@/lib/db";
import { headers } from "next/headers";
import { blogPathFromUrl } from "@/lib/paths";
import CopyButton from "@/components/CopyButton";

type GuideSite = {
  id: string;
  publicKey: string;
  basePath: string;
};

async function getBaseUrl() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ siteId: string; method: string }>;
}) {
  const account = await requireAccount();
  const { siteId, method } = await params;

  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: account.ownerId },
  });
  if (!site) notFound();

  const baseUrl = await getBaseUrl();
  const ssrBase = `${baseUrl}/sites/${site.publicKey}/blog`;
  // The customer's own blog path (e.g. "/knowledge-hub"), from their Public
  // blog URL. All snippets use this instead of a hardcoded "/blog".
  const guideSite: GuideSite = {
    id: site.id,
    publicKey: site.publicKey,
    basePath: blogPathFromUrl(site.blogBaseUrl),
  };

  if (method === "js-widget") {
    return <JsWidgetGuide site={guideSite} baseUrl={baseUrl} />;
  } else if (method === "reverse-proxy") {
    return <ReverseProxyGuide site={guideSite} ssrBase={ssrBase} baseUrl={baseUrl} />;
  } else if (method === "headless-api") {
    return <HeadlessApiGuide site={guideSite} baseUrl={baseUrl} />;
  } else if (method === "webhooks") {
    return <WebhooksGuide site={guideSite} />;
  }

  notFound();
}

/* -------------------------------------------------------------------------- */
/*                          1. JavaScript Widget Guide                        */
/* -------------------------------------------------------------------------- */
function JsWidgetGuide({ site, baseUrl }: { site: GuideSite; baseUrl: string }) {
  const embedCode = `<!-- 1. Paste this mount point wherever your content should appear -->
<div id="embedcms-content"></div>

<!-- 2. Paste this script tag at the bottom of your page, before </body> -->
<script
  src="${baseUrl}/embed.js"
  data-site="${site.publicKey}"
  data-target="#embedcms-content"
  defer
></script>`;

  return (
    <div className="space-y-6">
      <Header siteId={site.id} title="JavaScript Widget Integration" method="Widget" />

      <section className="card card-pad space-y-4">
        <div>
          <h2 className="font-semibold text-lg">Introduction</h2>
          <p className="text-sm text-zinc-500 mt-1">
            This method is a simple copy-paste widget that works on any website or CMS (WordPress, Webflow, Squarespace, Wix, Shopify, or plain HTML) that supports custom HTML blocks.
          </p>
        </div>

        <div className="rounded-xl bg-green-50 border border-green-200 p-4 text-sm text-green-800 space-y-1">
          <p className="font-semibold">💡 What you get out-of-the-box:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Interactive post grid/list layouts</li>
            <li>Instant tag &amp; category filtering tabs</li>
            <li>Debounced search bar</li>
            <li>Full dynamic article viewer overlay</li>
            <li>Built-in social sharing + reading time displays</li>
          </ul>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Step-by-Step Instructions</h2>

        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-semibold text-sm text-zinc-700">Step 1: Copy your Integration Code</h3>
            <div className="relative">
              <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-xs leading-relaxed text-zinc-200">
                <code>{embedCode}</code>
              </pre>
              <div className="absolute top-2 right-2">
                <CopyButton text={embedCode} label="Copy Snippet" />
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <h3 className="font-semibold text-sm text-zinc-700">Step 2: Paste Into Your Site Builder</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-zinc-200 p-4 space-y-1.5">
                <p className="font-semibold text-xs text-zinc-400 uppercase tracking-wide">WordPress</p>
                <p className="text-sm">Edit your target page &rarr; Add a <strong>Custom HTML</strong> block &rarr; Paste your snippet inside it &rarr; Publish page.</p>
              </div>
              <div className="rounded-xl border border-zinc-200 p-4 space-y-1.5">
                <p className="font-semibold text-xs text-zinc-400 uppercase tracking-wide">Webflow</p>
                <p className="text-sm">Open designer &rarr; Drag an <strong>Embed</strong> component onto your layout &rarr; Paste code &rarr; Click Save &amp; Publish.</p>
              </div>
              <div className="rounded-xl border border-zinc-200 p-4 space-y-1.5">
                <p className="font-semibold text-xs text-zinc-400 uppercase tracking-wide">Squarespace</p>
                <p className="text-sm">Edit page &rarr; Add a <strong>Code Block</strong> at the preferred position &rarr; Paste code &rarr; Save &amp; Publish.</p>
              </div>
              <div className="rounded-xl border border-zinc-200 p-4 space-y-1.5">
                <p className="font-semibold text-xs text-zinc-400 uppercase tracking-wide">Wix / HTML</p>
                <p className="text-sm">Add custom element or Coded HTML frame &rarr; Paste your code &rarr; Position/scale the block on your screen.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Customization Options (Data Attributes)</h2>
        <p className="text-sm text-zinc-500">
          You can append these attributes onto your integration <code>&lt;script&gt;</code> element to tweak layout configurations:
        </p>

        <div className="overflow-x-auto rounded-xl border border-zinc-200">
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium text-zinc-500">Attribute</th>
                <th className="px-4 py-2.5 text-left font-medium text-zinc-500">Default</th>
                <th className="px-4 py-2.5 text-left font-medium text-zinc-500">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs">data-view</td>
                <td className="px-4 py-2.5 font-mono text-xs">&quot;grid&quot;</td>
                <td className="px-4 py-2.5">Changes card structure to <code>&quot;list&quot;</code> view.</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs">data-limit</td>
                <td className="px-4 py-2.5 font-mono text-xs">9</td>
                <td className="px-4 py-2.5">Number of blogs to show per page before pagination.</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs">data-search</td>
                <td className="px-4 py-2.5 font-mono text-xs">&quot;true&quot;</td>
                <td className="px-4 py-2.5">Set to <code>&quot;false&quot;</code> to hide the search box.</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-mono text-xs">data-accent</td>
                <td className="px-4 py-2.5 font-mono text-xs">Site color</td>
                <td className="px-4 py-2.5">Override accent colors with any CSS color string (e.g. <code>#ef4444</code>).</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                         2. Reverse Proxy & Subdomain                       */
/* -------------------------------------------------------------------------- */
function ReverseProxyGuide({
  site,
  ssrBase,
  baseUrl,
}: {
  site: GuideSite;
  ssrBase: string;
  baseUrl: string;
}) {
  const host = baseUrl.replace(/^https?:\/\//, "");
  const bp = site.basePath;
  const vercelJson = `{
  "rewrites": [
    { "source": "${bp}", "destination": "${ssrBase}" },
    { "source": "${bp}/:path*", "destination": "${ssrBase}/:path*" }
  ]
}`;

  const nginxConf = `location ${bp}/ {
  proxy_pass ${ssrBase}/;
  proxy_set_header Host ${host};
}`;

  return (
    <div className="space-y-6">
      <Header siteId={site.id} title="Reverse Proxy &amp; Subdomains (SEO)" method="SSR Pages" />

      <section className="card card-pad space-y-4">
        <div>
          <h2 className="font-semibold text-lg">Introduction</h2>
          <p className="text-sm text-zinc-500 mt-1">
            To rank on Google, your blog pages must be server-side rendered (SSR) and served <strong>directly from your main domain</strong> (e.g., <code>example.com/blog</code>). 
            This guide configures path rewrites so requests to your site route directly to EmbedCMS pages seamlessly.
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-sm text-blue-800 space-y-1">
          <p className="font-semibold">💡 Critical Step: Set your Public Blog URL</p>
          <p>
            Go to the site dashboard and set your <strong>Public blog URL</strong> to exactly where your blogs will live (e.g., <code>https://yourdomain.com/blog</code>). 
            EmbedCMS uses this value to automatically generate canonical tags (<code>&lt;link rel=&quot;canonical&quot;&gt;</code>) for all pages, letting Google know your site is the original publisher.
          </p>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Deploying on Vercel (Recommended)</h2>
        <p className="text-sm text-zinc-500">
          If your frontend project is deployed on Vercel, you can set up path rewriting in your repository.
        </p>

        <div className="space-y-4 text-sm">
          <div className="space-y-1">
            <p className="font-semibold text-zinc-700">1. Create a <code>vercel.json</code> file at the root of your project directory.</p>
            <p className="text-xs text-zinc-400">If you are using Next.js or static exports, place it right next to your <code>package.json</code>.</p>
          </div>

          <div className="space-y-1">
            <p className="font-semibold text-zinc-700">2. Paste this rewrite block into your <code>vercel.json</code> file:</p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-xs leading-relaxed text-zinc-200">
                <code>{vercelJson}</code>
              </pre>
              <div className="absolute top-2 right-2">
                <CopyButton text={vercelJson} label="Copy JSON" />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <p className="font-semibold text-zinc-700">3. Deploy the changes to Vercel.</p>
            <p className="text-sm text-zinc-500">Visiting <code>yourdomain.com{bp}</code> will now pull and render the styled blog pages instantly without changes to your frontend routing.</p>
          </div>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Alternative: Nginx Configuration</h2>
        <p className="text-sm text-zinc-500">
          If you are managing your own Linux/VPS server with Nginx, add the following configuration rule inside your server block:
        </p>
        <div className="relative">
          <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-xs leading-relaxed text-zinc-200">
            <code>{nginxConf}</code>
          </pre>
          <div className="absolute top-2 right-2">
            <CopyButton text={nginxConf} label="Copy Config" />
          </div>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Alternative: Setup Custom Subdomain (CNAME)</h2>
        <p className="text-sm text-zinc-500">
          If you want to serve your blog from a dedicated subdomain (like <code>blog.yourdomain.com</code>):
        </p>
        <ul className="list-decimal pl-5 text-sm space-y-2">
          <li>Go to your Domain Provider settings (GoDaddy, Namecheap, Cloudflare).</li>
          <li>Add a new <strong>CNAME</strong> record:
            <ul className="list-disc pl-5 mt-1 font-mono text-xs">
              <li>Name/Host: <code>blog</code></li>
              <li>Value/Target: <code>{host}</code></li>
            </ul>
          </li>
          <li>Go to Site settings in your EmbedCMS dashboard, enter <code>blog.yourdomain.com</code> into the **Blog subdomain** input, and click Save.</li>
        </ul>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             3. Headless REST API                           */
/* -------------------------------------------------------------------------- */
function HeadlessApiGuide({ site, baseUrl }: { site: GuideSite; baseUrl: string }) {
  const listUrl = `${baseUrl}/api/v1/posts?site=${site.publicKey}`;
  const detailsUrl = `${baseUrl}/api/v1/posts/welcome-to-our-blog?site=${site.publicKey}`;

  const nextCode = `// app${site.basePath}/page.tsx (Next.js App Router)
import Link from 'next/link';

interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  readingTime: number;
}

export default async function BlogIndex() {
  const res = await fetch('${listUrl}', {
    next: { revalidate: 60 } // Cache and revalidate every minute
  });
  const { posts } = await res.json();

  return (
    <div className="max-w-4xl mx-auto py-10 px-6">
      <h1 className="text-3xl font-bold mb-6">Blog</h1>
      <div className="grid gap-6 sm:grid-cols-2">
        {posts.map((post: Post) => (
          <div key={post.id} className="border border-zinc-200 rounded-xl p-5 hover:shadow-md transition">
            <h2 className="text-xl font-bold">{post.title}</h2>
            <p className="text-sm text-zinc-500 mt-2">{post.excerpt}</p>
            <Link href={\`${site.basePath}/\${post.slug}\`} className="mt-4 inline-block text-green-600 font-semibold">
              Read More &rarr;
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}`;

  return (
    <div className="space-y-6">
      <Header siteId={site.id} title="Headless JSON API Integration" method="JSON API" />

      <section className="card card-pad space-y-4">
        <div>
          <h2 className="font-semibold text-lg">Introduction</h2>
          <p className="text-sm text-zinc-500 mt-1">
            EmbedCMS is fully headless. You can query our standard JSON API to retrieve post details, categories, and categories count, then build and style your custom pages completely using Tailwind CSS.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 p-4 space-y-2">
          <p className="text-sm font-semibold">🔑 Authentication &amp; Headers</p>
          <p className="text-xs text-zinc-500">
            No Authorization header is required! All endpoints require the <code>?site=</code> URL query parameter and have CORS enabled (<code>Access-Control-Allow-Origin: *</code>).
          </p>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">API Endpoints Reference</h2>

        <div className="space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="badge badge-green font-mono text-xs uppercase px-2 py-0.5">GET</span>
              <span className="font-mono text-sm font-bold">List Published Posts</span>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-3 text-xs text-zinc-200 mt-1">
              <code>{listUrl}</code>
            </pre>
          </div>

          <div className="space-y-1 pt-2">
            <div className="flex items-center gap-2">
              <span className="badge badge-green font-mono text-xs uppercase px-2 py-0.5">GET</span>
              <span className="font-mono text-sm font-bold">Single Post Details</span>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-3 text-xs text-zinc-200 mt-1">
              <code>{detailsUrl}</code>
            </pre>
          </div>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Next.js App Router Integration Example</h2>
        <div className="relative">
          <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-xs leading-relaxed text-zinc-200">
            <code>{nextCode}</code>
          </pre>
          <div className="absolute top-2 right-2">
            <CopyButton text={nextCode} label="Copy Example Code" />
          </div>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                            4. Webhooks Integration                         */
/* -------------------------------------------------------------------------- */
function WebhooksGuide({ site }: { site: GuideSite }) {
  const payloadFormat = `{
  "event": "post.saved",
  "timestamp": "2026-07-08T18:00:00.000Z",
  "post": {
    "id": "post_id_here",
    "title": "Welcome Post",
    "slug": "welcome-post",
    "status": "published",
    "type": "blog"
  }
}`;

  return (
    <div className="space-y-6">
      <Header siteId={site.id} title="Webhooks &amp; Automated Rebuilds" method="Webhooks" />

      <section className="card card-pad space-y-4">
        <div>
          <h2 className="font-semibold text-lg">Introduction</h2>
          <p className="text-sm text-zinc-500 mt-1">
            If your target site is statically generated (such as Gatsby, Astro, Next.js static exports, or Jekyll) or uses revalidation caching, you need a way to tell your hosting platform to rebuild when content changes. Webhooks handle this automatically.
          </p>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Setup Process on Vercel</h2>

        <div className="space-y-4 text-sm">
          <div className="space-y-1">
            <p className="font-semibold text-zinc-700">Step 1: Create a Deploy Hook in Vercel</p>
            <ol className="list-decimal pl-5 space-y-1 text-zinc-500">
              <li>Log into your Vercel Dashboard and open your project.</li>
              <li>Go to <strong>Settings</strong> &rarr; <strong>Git</strong> &rarr; <strong>Deploy Hooks</strong>.</li>
              <li>Give it a name (e.g. &quot;EmbedCMS Trigger&quot;) and specify your deployment branch (e.g. <code>main</code>).</li>
              <li>Click <strong>Create</strong> and copy the generated HTTP POST URL.</li>
            </ol>
          </div>

          <div className="space-y-1 pt-2">
            <p className="font-semibold text-zinc-700">Step 2: Add URL to Site settings</p>
            <p className="text-zinc-500">
              Go to the bottom of your site dashboard on EmbedCMS, paste the copied Vercel URL into the <strong>Webhook URL</strong> field, and click <strong>Save settings</strong>.
            </p>
          </div>

          <div className="space-y-1 pt-2">
            <p className="font-semibold text-zinc-700">Step 3: Trigger a Build</p>
            <p className="text-zinc-500">
              Create, update, or publish any post inside the EmbedCMS editor. EmbedCMS will immediately trigger a POST request to your Vercel URL, and your project will rebuild and go live.
            </p>
          </div>
        </div>
      </section>

      <section className="card card-pad space-y-4">
        <h2 className="font-semibold text-lg">Webhook Request Details</h2>
        <p className="text-sm text-zinc-500">
          EmbedCMS sends a <code>POST</code> request containing JSON. If you are building a custom endpoint to listen to updates, here is the JSON body payload:
        </p>

        <div className="relative">
          <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-xs leading-relaxed text-zinc-200">
            <code>{payloadFormat}</code>
          </pre>
          <div className="absolute top-2 right-2">
            <CopyButton text={payloadFormat} label="Copy JSON" />
          </div>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              5. Header Helper                              */
/* -------------------------------------------------------------------------- */
function Header({ siteId, title, method }: { siteId: string; title: string; method: string }) {
  let ssrStatus = "";
  let seoRating = "";
  let description = "";

  if (method === "Widget") {
    ssrStatus = "❌ Client-Side Rendered (CSR)";
    seoRating = "Medium (Requires JavaScript to index)";
    description = "Because the widget runs in the client browser, search engine crawlers must run JavaScript to index the blog articles. This might result in a delay or indexing issues on weaker search engines.";
  } else if (method === "SSR Pages") {
    ssrStatus = "✅ Server-Side Rendered (SSR)";
    seoRating = "Excellent (Instantly Crawlable)";
    description = "Perfect for SEO. EmbedCMS pre-renders the HTML on our servers and forwards it under your own domain. Search engines read your content instantly without any client-side JavaScript execution.";
  } else if (method === "JSON API") {
    ssrStatus = "⚙ Stack Dependent";
    seoRating = "Developer Controlled";
    description = "Your SEO score depends on your frontend stack. If you fetch the API in Next.js Server Components, you get full SSR benefits. If you fetch client-side using React's useEffect, it behaves as CSR.";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Link href={`/dashboard/sites/${siteId}`} className="text-sm font-semibold text-zinc-500 hover:text-brand transition">
          &larr; Back to Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <span className="badge badge-sky">{method}</span>
        </div>
      </div>

      {ssrStatus && (
        <div className="card card-pad border-l-4 border-l-brand space-y-2 bg-white">
          <div className="flex flex-wrap gap-4 text-xs font-semibold text-zinc-700">
            <div>
              <span className="text-zinc-400">Rendering Mode:</span>{" "}
              <span className="text-zinc-900">{ssrStatus}</span>
            </div>
            <div>
              <span className="text-zinc-400">SEO Rating:</span>{" "}
              <span className="text-zinc-900">{seoRating}</span>
            </div>
          </div>
          <p className="text-xs text-zinc-500 leading-normal">
            {description}
          </p>
        </div>
      )}
    </div>
  );
}
