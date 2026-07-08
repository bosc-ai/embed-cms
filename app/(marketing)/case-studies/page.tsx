export default function CaseStudies() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">Case Studies</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Empowering websites worldwide.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            Read how businesses and developers integrated EmbedCMS to publish articles seamlessly to their target layouts.
          </p>
        </div>

        {/* Case Studies Grid */}
        <div className="grid gap-8 sm:grid-cols-2">
          {[
            {
              badge: "NEXT.JS HEADLESS",
              title: "How SheetPilot built their Headless API blog in 4 hours",
              desc: "SheetPilot, a Google Sheets automation platform, wanted a blog that looked native inside their dark-mode Next.js website. Rather than spinning up a heavy WordPress server, they integrated EmbedCMS's Headless JSON REST API. Their frontend fetches posts dynamically on-demand and renders them with styled Tailwind elements.",
              result: "Result: 100% design alignment · 0 server overhead"
            },
            {
              badge: "STATIC SITE REBUILDS",
              title: "How Acme Spices automated static Vercel redeploys",
              desc: "Acme Spices hosts a fast, static landing page on Vercel. They needed non-technical writers to publish spice guides without touching code. We integrated EmbedCMS's Vercel Webhook Deploy Trigger. Now, whenever writers save a post in the EmbedCMS dashboard, a Vercel build is automatically triggered, updating the live site instantly.",
              result: "Result: Auto-rebuilding static pages · 1.2s page loads"
            }
          ].map((c) => (
            <div key={c.title} className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition flex flex-col justify-between">
              <div>
                <span className="inline-block rounded bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-bold mb-4">
                  {c.badge}
                </span>
                <h3 className="text-xl font-bold text-white mb-3">{c.title}</h3>
                <p className="text-sm leading-relaxed text-zinc-500 mb-6">{c.desc}</p>
              </div>
              <div className="text-sm font-semibold text-emerald-400 border-t border-zinc-900 pt-4">
                {c.result}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
