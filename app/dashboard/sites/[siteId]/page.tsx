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
import SiteConnectionVerifier from "@/components/SiteConnectionVerifier";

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
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
            site.verified
              ? "bg-green-100 text-green-800"
              : "bg-zinc-100 text-zinc-500"
          }`}>
            {site.verified ? "🟢 Connected" : "⚪ Unverified"}
          </span>
        </div>
        <div className="flex gap-2">
          <a
            href={`/sites/${site.publicKey}/blog`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            Preview blog ↗
          </a>
          <Link
            href={`/dashboard/sites/${site.id}/posts/new`}
            className="btn btn-primary btn-sm"
          >
            + New post
          </Link>
        </div>
      </div>

      {/* Integration Guides Grid */}
      <section className="space-y-3">
        <h2 className="font-semibold text-lg">Connect to your website</h2>
        <p className="text-sm text-zinc-500">
          EmbedCMS is a headless CMS. Choose an integration method below to render blog posts on your target website.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href={`/dashboard/sites/${site.id}/guides/js-widget`}
            className="card card-pad hover:-translate-y-0.5 hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xl">🔌</span>
                <span className="badge badge-green">Widget</span>
              </div>
              <h3 className="font-bold text-zinc-800 mt-3">JavaScript Snippet</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Best for WordPress, Webflow, Wix, Squarespace, and custom HTML pages. Copy-paste a simple script in 2 minutes.
              </p>
            </div>
            <span className="text-sm font-semibold text-brand mt-4 block">View Setup Guide &rarr;</span>
          </Link>

          <Link
            href={`/dashboard/sites/${site.id}/guides/reverse-proxy`}
            className="card card-pad hover:-translate-y-0.5 hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xl">🚀</span>
                <span className="badge badge-sky">SEO Pages</span>
              </div>
              <h3 className="font-bold text-zinc-800 mt-3">Reverse Proxy &amp; Subdomains</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Best for Vercel, Netlify, or Nginx. Serve styled, server-rendered posts directly from your main domain at <code>/blog/*</code>.
              </p>
            </div>
            <span className="text-sm font-semibold text-brand mt-4 block">View Setup Guide &rarr;</span>
          </Link>

          <Link
            href={`/dashboard/sites/${site.id}/guides/headless-api`}
            className="card card-pad hover:-translate-y-0.5 hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xl">🔑</span>
                <span className="badge badge-amber">JSON API</span>
              </div>
              <h3 className="font-bold text-zinc-800 mt-3">Headless REST API</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Best for Next.js, Gatsby, Svelte, Nuxt, or mobile apps. Fetch JSON data and style completely with your own CSS/Tailwind.
              </p>
            </div>
            <span className="text-sm font-semibold text-brand mt-4 block">View Setup Guide &rarr;</span>
          </Link>

          <Link
            href={`/dashboard/sites/${site.id}/guides/webhooks`}
            className="card card-pad hover:-translate-y-0.5 hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xl">⚡</span>
                <span className="badge badge-purple">Webhooks</span>
              </div>
              <h3 className="font-bold text-zinc-800 mt-3">Webhooks &amp; Build Triggers</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Automatically trigger Vercel/Netlify redeploys or Next.js on-demand cache revalidation when post updates are published.
              </p>
            </div>
            <span className="text-sm font-semibold text-brand mt-4 block">View Setup Guide &rarr;</span>
          </Link>
        </div>
      </section>

      {/* Verification Checkpoint */}
      <SiteConnectionVerifier siteId={site.id} publicKey={site.publicKey} baseUrl={baseUrl} domain={site.domain} />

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
                  <div className="flex items-center gap-4">
                    {post.status === "published" && (
                      <a
                        href={
                          site.blogBaseUrl
                            ? (site.blogBaseUrl.endsWith("/") ? `${site.blogBaseUrl}${post.slug}` : `${site.blogBaseUrl}/${post.slug}`)
                            : `/sites/${site.publicKey}/blog/${post.slug}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-brand hover:text-green-700 transition"
                      >
                        Preview ↗
                      </a>
                    )}
                    {postBadge(post.status, post.publishedAt)}
                  </div>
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


