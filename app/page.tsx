import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <main className="flex-1">
      {/* Nav */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-lg font-bold tracking-tight">
          Embed<span className="text-brand">CMS</span>
        </span>
        <nav className="flex items-center gap-3 text-sm font-medium">
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-lg bg-brand px-4 py-2 text-white hover:opacity-90"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="px-3 py-2 text-slate-600 hover:text-slate-900">
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-brand px-4 py-2 text-white hover:opacity-90"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 pt-16 pb-20 text-center">
        <p className="mb-4 inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-brand">
          Headless CMS · works on any website
        </p>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          A content platform for{" "}
          <span className="text-brand">websites you don&apos;t want to rebuild</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
          Write blogs, articles, case studies and resources in one place. Paste a single
          snippet into your WordPress, Webflow or custom site — publish here and it appears
          there. No replatforming, no plugins to maintain.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:opacity-90"
          >
            Start publishing free
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            Log in
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-6 pb-20">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: "Connect your site",
              body: "Create a site and copy your embed snippet — a tiny script + container div.",
            },
            {
              step: "2",
              title: "Paste the snippet",
              body: "Drop it into the <head> or <body> of any page, anywhere you want content to appear.",
            },
            {
              step: "3",
              title: "Publish from here",
              body: "Write a post, hit publish, and it instantly shows up on your live website.",
            },
          ].map((c) => (
            <div key={c.step} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-bold text-white">
                {c.step}
              </div>
              <h3 className="mt-4 font-semibold">{c.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{c.body}</p>
            </div>
          ))}
        </div>

        {/* Snippet preview */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl">
          <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-red-400" />
            <span className="h-3 w-3 rounded-full bg-yellow-400" />
            <span className="h-3 w-3 rounded-full bg-green-400" />
            <span className="ml-2 text-xs text-slate-400">your-website.html</span>
          </div>
          <pre className="overflow-x-auto p-5 text-sm leading-relaxed text-slate-200">
            <code>{`<!-- Paste anywhere your content should appear -->
<div id="embedcms-content"></div>
<script
  src="https://your-embedcms.app/embed.js"
  data-site="pub_your_key_here"
  data-target="#embedcms-content"
></script>`}</code>
          </pre>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        EmbedCMS — built as an end-to-end demo.
      </footer>
    </main>
  );
}
