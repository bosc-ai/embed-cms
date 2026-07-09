import Link from "next/link";

export default function MethodsHub() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">Integration Methods</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Four ways to connect your CMS blog.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            Choose the method that fits your tech stack, from a simple 2-minute script copy-paste to custom headless API configurations.
          </p>
        </div>

        {/* Methods Grid */}
        <div className="grid gap-8 sm:grid-cols-2">
          {/* Method 1 */}
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition flex flex-col justify-between">
            <div>
              <span className="inline-block rounded bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-bold mb-4">
                METHOD 1
              </span>
              <h3 className="text-xl font-bold text-white mb-2">JavaScript Snippet Widget</h3>
              <p className="text-sm leading-relaxed text-zinc-500 mb-6">
                The fastest way to embed your blog. Paste a 2-line code snippet into any page. EmbedCMS automatically handles routing, styling, categories, and search.
              </p>
            </div>
            <Link href="/methods/js-widget" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
              View Widget Docs &amp; Demo &rarr;
            </Link>
          </div>

          {/* Method 2 */}
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition flex flex-col justify-between">
            <div>
              <span className="inline-block rounded bg-sky-950 text-sky-400 border border-sky-500/20 px-2 py-0.5 text-xs font-bold mb-4">
                METHOD 2
              </span>
              <h3 className="text-xl font-bold text-white mb-2">Headless JSON REST API</h3>
              <p className="text-sm leading-relaxed text-zinc-500 mb-6">
                Fetch posts in raw JSON format from our developer endpoint. Perfect for Next.js, Gatsby, or mobile apps. You have complete design control.
              </p>
            </div>
            <Link href="/methods/headless-api" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
              View API Docs &amp; Demo &rarr;
            </Link>
          </div>

          {/* Method 3 */}
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition flex flex-col justify-between">
            <div>
              <span className="inline-block rounded bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-bold mb-4">
                METHOD 3
              </span>
              <h3 className="text-xl font-bold text-white mb-2">Reverse Proxy Rewrites</h3>
              <p className="text-sm leading-relaxed text-zinc-500 mb-6">
                Map `/blog` directly to EmbedCMS&apos;s server-rendered pages using Vercel `vercel.json` rewrites or Nginx redirects. Best for search engine crawlability.
              </p>
            </div>
            <Link href="/methods/reverse-proxy" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
              View Proxy Docs &amp; Demo &rarr;
            </Link>
          </div>

          {/* Method 4 */}
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition flex flex-col justify-between">
            <div>
              <span className="inline-block rounded bg-amber-950 text-amber-400 border border-amber-500/20 px-2 py-0.5 text-xs font-bold mb-4">
                METHOD 4
              </span>
              <h3 className="text-xl font-bold text-white mb-2">Webhooks &amp; Build Triggers</h3>
              <p className="text-sm leading-relaxed text-zinc-500 mb-6">
                Ping external servers or static hosting pipelines (Vercel, Netlify) to trigger automated rebuilds or revalidation whenever content changes.
              </p>
            </div>
            <Link href="/methods/webhooks" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
              View Webhook Docs &amp; Simulator &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
