import Link from "next/link";

export default function Home() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950">
      {/* Background decoration */}
      <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80" aria-hidden="true">
        <div className="relative left-[calc(50%-11rem)] aspect-1155/678 w-[36rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-emerald-500 to-emerald-950 opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72rem]"></div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-950/50 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400 mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          Headless CMS · Embeds anywhere in 2 minutes
        </div>
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-6xl">
          Write content once. <span className="text-emerald-500">Embed it anywhere.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-400">
          EmbedCMS is a lightweight headless CMS. Publish posts, resources, and articles using our rich editor, and render them on your website in 2 minutes.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link href="/signup" className="rounded-xl bg-emerald-500 px-6 py-3.5 text-base font-semibold text-zinc-950 hover:bg-emerald-400 hover:-translate-y-0.5 transition shadow-lg shadow-emerald-500/10">
            Create Free Account &rarr;
          </Link>
          <Link href="/how-it-works" className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-6 py-3.5 text-base font-semibold text-zinc-200 hover:bg-zinc-800 hover:-translate-y-0.5 transition">
            How it works
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-t border-zinc-900 bg-zinc-950/50 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-white">Why developers choose EmbedCMS</h2>
            <p className="mt-4 text-zinc-400">Simple integrations. Absolute design flexibility.</p>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {[
              {
                title: "2-Minute Snippet",
                desc: "No complicated API configurations required. Copy and paste our script tag to mount a complete, styled blog immediately."
              },
              {
                title: "100% Headless API",
                desc: "Prefer server rendering or custom layouts? Fetch raw JSON posts from our endpoints and style completely with your own CSS."
              },
              {
                title: "SEO Ready Proxy",
                desc: "Serve static or server-rendered pages directly from your main domain using reverse proxy rewrites to improve Google rank."
              }
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-zinc-900 bg-zinc-900/20 p-8 hover:border-zinc-800 transition">
                <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
                <p className="text-sm leading-relaxed text-zinc-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Snippet Preview */}
      <section className="border-t border-zinc-900 bg-zinc-950 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid gap-12 md:grid-cols-2 items-center">
            <div>
              <h2 className="text-3xl font-extrabold text-white leading-tight">Embed with a simple script snippet.</h2>
              <p className="mt-4 text-zinc-400 leading-relaxed">
                Mount your blog onto any target container. EmbedCMS automatically injects category filters, search bars, pagination, and dynamic detail overlays.
              </p>
              <Link href="/methods" className="mt-6 inline-flex items-center text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
                See all integration methods &rarr;
              </Link>
            </div>
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-2xl">
              <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-red-500/30" />
                <span className="h-3 w-3 rounded-full bg-yellow-500/30" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/30" />
                <span className="ml-2 text-xs font-mono text-zinc-500">your-website.html</span>
              </div>
              <pre className="overflow-x-auto p-6 text-xs leading-relaxed text-zinc-300 font-mono">
                <code>{`<!-- 1. Mount point -->
<div id="embedcms-content"></div>

<!-- 2. Embed snippet -->
<script
  src="https://embedcms.com/embed.js"
  data-site="YOUR_PUBLIC_KEY"
  data-target="#embedcms-content"
  defer
></script>`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
