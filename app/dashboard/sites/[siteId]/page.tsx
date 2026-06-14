import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateSiteAction, deleteSiteAction } from "@/lib/actions";
import EmbedSnippet from "@/components/EmbedSnippet";
import ConfirmButton from "@/components/ConfirmButton";

async function getBaseUrl() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const TYPE_LABELS: Record<string, string> = {
  blog: "Blog",
  article: "Article",
  "case-study": "Case study",
  resource: "Resource",
};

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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm text-slate-500 hover:text-slate-700">
            ← All sites
          </Link>
          <h1 className="mt-1 text-2xl font-bold">{site.name}</h1>
        </div>
        <div className="flex gap-2">
          <a
            href={`/demo.html?site=${site.publicKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Preview live ↗
          </a>
          <Link
            href={`/dashboard/sites/${site.id}/posts/new`}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            + New post
          </Link>
        </div>
      </div>

      {/* Embed snippet */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <EmbedSnippet baseUrl={baseUrl} publicKey={site.publicKey} />
      </section>

      {/* Posts */}
      <section>
        <h2 className="mb-3 font-semibold">Posts</h2>
        {site.posts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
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
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {site.posts.map((post) => (
              <li key={post.id}>
                <Link
                  href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{post.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {TYPE_LABELS[post.type] ?? post.type} · updated{" "}
                      {post.updatedAt.toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      post.status === "published"
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {post.status === "published" ? "Published" : "Draft"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-semibold">Site settings</h2>
        <form action={updateSiteAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="siteId" value={site.id} />
          <label>
            <span className="mb-1 block text-sm font-medium text-slate-700">Name</span>
            <input
              name="name"
              defaultValue={site.name}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label>
            <span className="mb-1 block text-sm font-medium text-slate-700">Domain</span>
            <input
              name="domain"
              defaultValue={site.domain ?? ""}
              placeholder="www.acme.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label>
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Accent color
            </span>
            <input
              type="color"
              name="themeColor"
              defaultValue={site.themeColor}
              className="h-10 w-20 cursor-pointer rounded-lg border border-slate-300"
            />
          </label>
          <div className="flex items-end">
            <button className="rounded-lg bg-brand px-5 py-2 font-semibold text-white hover:opacity-90">
              Save settings
            </button>
          </div>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-500">
          <p>
            Public key:{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
              {site.publicKey}
            </code>
          </p>
        </div>
      </section>

      {/* Danger zone */}
      <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-800">Delete site</h2>
        <p className="mt-1 text-sm text-red-700">
          Permanently deletes this site and all its posts. This cannot be undone.
        </p>
        <form action={deleteSiteAction} className="mt-3">
          <input type="hidden" name="siteId" value={site.id} />
          <ConfirmButton
            message={`Delete "${site.name}" and all its posts? This cannot be undone.`}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Delete site
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
