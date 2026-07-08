import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateSiteAction, deleteSiteAction } from "@/lib/actions";
import EmbedSnippet from "@/components/EmbedSnippet";
import ConfirmButton from "@/components/ConfirmButton";
import SubmitButton from "@/components/SubmitButton";
import CopyButton from "@/components/CopyButton";

async function getBaseUrl() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const TYPE_LABELS: Record<string, string> = {
  blog: "Blog",
  article: "Article",
  "case-study": "Case study",
  resource: "Resource",
};

function postBadge(status: string, publishedAt: Date | null) {
  const scheduled =
    status === "published" && publishedAt && publishedAt.getTime() > Date.now();
  if (scheduled) return <span className="badge badge-sky">Scheduled</span>;
  if (status === "published")
    return <span className="badge badge-green">Published</span>;
  return <span className="badge badge-amber">Draft</span>;
}

export default async function SitePage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const user = await requireUser();
  const { siteId } = await params;

  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: user.id },
    include: { posts: { orderBy: { updatedAt: "desc" } } },
  });
  if (!site) notFound();

  const baseUrl = await getBaseUrl();
  const publishedCount = site.posts.filter((p) => p.status === "published").length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="h-4 w-4 rounded-full"
            style={{ background: site.themeColor }}
          />
          <h1 className="text-2xl font-bold tracking-tight">{site.name}</h1>
        </div>
        <div className="flex gap-2">
          <a
            href={`/demo.html?site=${site.publicKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            Preview live ↗
          </a>
          <Link
            href={`/dashboard/sites/${site.id}/posts/new`}
            className="btn btn-primary btn-sm"
          >
            + New post
          </Link>
        </div>
      </div>

      {/* Embed snippet */}
      <section className="card card-pad">
        <EmbedSnippet baseUrl={baseUrl} publicKey={site.publicKey} />
      </section>

      {/* Real SEO pages (hosted blog) */}
      <HostedBlogSection
        baseUrl={baseUrl}
        publicKey={site.publicKey}
        customDomain={site.customDomain}
        blogBaseUrl={site.blogBaseUrl}
      />

      {/* Webhooks & external deployments */}
      <WebhookSection webhookUrl={site.webhookUrl} />

      {/* Export — content ownership */}
      <section className="card card-pad">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-semibold">Export this site</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Download every published post as a ready-to-host website — HTML pages,
              Markdown source, images, RSS &amp; sitemap. It&apos;s fully self-contained:
              host it on your own domain and your content stays yours, even if you stop
              using EmbedCMS.
            </p>
          </div>
          <a
            href={`/api/sites/${site.id}/export`}
            className="btn btn-secondary shrink-0"
          >
            ⬇ Export site
          </a>
        </div>
      </section>

      {/* Posts */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">
            Posts <span className="text-sm font-normal text-zinc-400">
              ({publishedCount} live)
            </span>
          </h2>
        </div>
        {site.posts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--border)] p-12 text-center text-sm text-zinc-500">
            No posts yet.{" "}
            <Link
              href={`/dashboard/sites/${site.id}/posts/new`}
              className="font-medium text-brand"
            >
              Write your first post
            </Link>
            .
          </p>
        ) : (
          <ul className="card divide-y divide-[var(--border)] overflow-hidden">
            {site.posts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-zinc-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{post.title}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {TYPE_LABELS[post.type] ?? post.type} · updated{" "}
                      {post.updatedAt.toLocaleDateString()}
                    </p>
                  </div>
                  {postBadge(post.status, post.publishedAt)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Settings */}
      <section className="card card-pad">
        <h2 className="font-semibold">Site settings</h2>
        <form action={updateSiteAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="siteId" value={site.id} />
          <label>
            <span className="label">Name</span>
            <input name="name" defaultValue={site.name} className="input" />
          </label>
          <label>
            <span className="label">Domain</span>
            <input
              name="domain"
              defaultValue={site.domain ?? ""}
              placeholder="www.acme.com"
              className="input"
            />
          </label>
          <label>
            <span className="label">
              Blog subdomain <span className="hint">(optional — Option A)</span>
            </span>
            <input
              name="customDomain"
              defaultValue={site.customDomain ?? ""}
              placeholder="blog.yourdomain.com"
              className="input"
            />
          </label>
          <label>
            <span className="label">
              Public blog URL <span className="hint">(sets the SEO canonical)</span>
            </span>
            <input
              name="blogBaseUrl"
              defaultValue={site.blogBaseUrl ?? ""}
              placeholder="https://yourdomain.com/blog"
              className="input"
            />
          </label>
          <label>
            <span className="label">
              Webhook URL <span className="hint">(triggered on post save/delete)</span>
            </span>
            <input
              name="webhookUrl"
              defaultValue={site.webhookUrl ?? ""}
              placeholder="https://api.yourdomain.com/webhooks/embedcms"
              className="input"
            />
          </label>
          <label>
            <span className="label">Accent color</span>
            <input
              type="color"
              name="themeColor"
              defaultValue={site.themeColor}
              className="h-10 w-20 cursor-pointer rounded-lg border border-[var(--border)]"
            />
          </label>
          <div className="flex items-end">
            <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
          </div>
        </form>

        <div className="mt-6 border-t border-[var(--border)] pt-4 text-sm text-zinc-500">
          Public key:{" "}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">
            {site.publicKey}
          </code>
        </div>
      </section>

      {/* Danger zone */}
      <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-800">Delete site</h2>
        <p className="mt-1 text-sm text-red-700">
          Permanently deletes this site and all its posts. Export first if you want a copy.
        </p>
        <form action={deleteSiteAction} className="mt-3">
          <input type="hidden" name="siteId" value={site.id} />
          <ConfirmButton
            message={`Delete "${site.name}" and all its posts? This cannot be undone.`}
            className="btn btn-danger btn-sm"
          >
            Delete site
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}

function HostedBlogSection({
  baseUrl,
  publicKey,
  customDomain,
  blogBaseUrl,
}: {
  baseUrl: string;
  publicKey: string;
  customDomain: string | null;
  blogBaseUrl: string | null;
}) {
  const ssrBase = `${baseUrl}/sites/${publicKey}/blog`;
  const host = baseUrl.replace(/^https?:\/\//, "");
  const vercelSnippet = `{
  "rewrites": [
    { "source": "/blog", "destination": "${ssrBase}" },
    { "source": "/blog/:path*", "destination": "${ssrBase}/:path*" }
  ]
}`;
  const nginxSnippet = `location /blog/ {
  proxy_pass ${ssrBase}/;
  proxy_set_header Host ${host};
}`;
  const canonicalExample = blogBaseUrl
    ? `${blogBaseUrl.replace(/\/+$/, "")}/your-post-slug`
    : "https://yourdomain.com/blog/your-post-slug";

  return (
    <section className="card card-pad">
      <div className="flex items-center gap-2">
        <h2 className="font-semibold">Real pages on your own domain (SEO)</h2>
        <span className="badge badge-green">Server-rendered</span>
      </div>
      <p className="mt-1 text-sm text-zinc-500">
        Each post becomes a real, server-rendered page served <strong>from your own
        domain</strong> at <code>/blog/…</code> — full HTML, its own URL, and a
        self-referencing canonical. No redirect, no subdomain, no cross-domain
        canonical. Exactly what Google needs to rank it on your site.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] p-4">
          <p className="text-sm font-medium">1 · Set your Public blog URL</p>
          <p className="mt-1 text-sm text-zinc-500">
            In settings below, set <strong>Public blog URL</strong> to{" "}
            <code>https://yourdomain.com/blog</code>. That becomes the canonical:
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-xs text-zinc-200">
            <code>{`<link rel="canonical"\n  href="${canonicalExample}">`}</code>
          </pre>
        </div>
        <div className="rounded-xl border border-[var(--border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">2 · Point /blog at us (rewrite)</p>
            <CopyButton text={vercelSnippet} label="Copy" className="btn btn-ghost btn-sm" />
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            Add a reverse-proxy rewrite on your host so <code>/blog/*</code> serves
            these pages (Vercel <code>vercel.json</code> shown; Netlify/Cloudflare/nginx
            work too):
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-xs leading-relaxed text-zinc-200">
            <code>{vercelSnippet}</code>
          </pre>
        </div>
      </div>

      <details className="mt-3 text-sm text-zinc-600">
        <summary className="cursor-pointer select-none font-medium">nginx / Apache proxy</summary>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-xs leading-relaxed text-zinc-200">
          <code>{nginxSnippet}</code>
        </pre>
      </details>

      <div className="mt-4 rounded-xl border border-[var(--border)] p-4">
        <p className="text-sm font-medium">Preview the server-rendered pages</p>
        <a
          href={`/sites/${publicKey}/blog`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-block break-all text-sm font-medium text-brand"
        >
          {ssrBase} ↗
        </a>
        <p className="mt-2 text-xs text-zinc-500">
          Alternative: a dedicated subdomain — add a CNAME{" "}
          <code>blog → {host}</code> and set “Blog subdomain” in settings
          {customDomain ? (
            <>
              {" "}(connected: <code className="text-zinc-700">{customDomain}</code>)
            </>
          ) : null}
          .
        </p>
      </div>
    </section>
  );
}

function WebhookSection({ webhookUrl }: { webhookUrl: string | null }) {
  const payloadExample = `{
  "event": "post.saved",
  "timestamp": "2026-07-08T18:00:00.000Z",
  "post": {
    "id": "post_id",
    "title": "My Post",
    "slug": "my-post",
    "status": "published",
    "type": "blog",
    "tags": "news, product"
  }
}`;

  return (
    <section className="card card-pad">
      <div className="flex items-center gap-2">
        <h2 className="font-semibold">Webhooks &amp; Build Triggers</h2>
        <span className="badge badge-sky">Developer tool</span>
      </div>
      <p className="mt-1 text-sm text-zinc-500">
        Connect external websites (e.g. Next.js, Gatsby, custom servers) by triggering build pipelines or on-demand cache revalidation.
        Whenever a post is published, saved, or deleted, a POST request is fired to the Webhook URL with the event details.
      </p>

      {webhookUrl ? (
        <div className="mt-3 flex items-center gap-2 text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg border border-green-200">
          <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          <span>Active webhook target: <code>{webhookUrl}</code></span>
        </div>
      ) : (
        <div className="mt-3 text-sm text-zinc-500 bg-zinc-50 px-3 py-2 rounded-lg border border-[var(--border)]">
          No webhook configured. Add a Webhook URL in Settings below to begin.
        </div>
      )}

      <details className="mt-3 text-sm text-zinc-600">
        <summary className="cursor-pointer select-none font-medium">Show webhook payload format</summary>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-xs leading-relaxed text-zinc-200">
          <code>{payloadExample}</code>
        </pre>
      </details>
    </section>
  );
}
