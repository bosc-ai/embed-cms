import Link from "next/link";

export default function Pricing() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">Pricing</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Fair plans for teams of all sizes.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            Start embedding your blog content for free, and upgrade anytime to connect custom subdomains and add teammates.
          </p>
        </div>

        {/* Pricing Grid */}
        <div className="grid gap-8 sm:grid-cols-2 max-w-3xl mx-auto">
          {/* Plan 1 */}
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold text-white">Starter Plan</h3>
              <p className="mt-2 text-sm text-zinc-500">For personal sites, side projects, and testing.</p>
              <div className="mt-6 flex items-baseline text-white">
                <span className="text-5xl font-extrabold tracking-tight">$0</span>
                <span className="ml-1 text-sm font-semibold text-zinc-500">/forever</span>
              </div>
              <ul className="mt-8 space-y-3 text-sm text-zinc-400">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> 1 site project
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> Up to 15 published articles
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> JS Widget embedding
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> EmbedCMS branding
                </li>
              </ul>
            </div>
            <Link href="/signup" className="mt-8 block w-full rounded-lg bg-zinc-800 py-2.5 text-center text-sm font-semibold text-zinc-200 hover:bg-zinc-700 transition">
              Get Started Free
            </Link>
          </div>

          {/* Plan 2 (Popular) */}
          <div className="relative rounded-2xl border border-emerald-500 bg-zinc-900/20 p-8 transition flex flex-col justify-between shadow-2xl shadow-emerald-500/5">
            <span className="absolute top-0 right-8 -translate-y-1/2 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-950">
              Popular
            </span>
            <div>
              <h3 className="text-xl font-bold text-white">Pro Creator Plan</h3>
              <p className="mt-2 text-sm text-zinc-500">For professional blogs, custom domains, and SaaS marketing.</p>
              <div className="mt-6 flex items-baseline text-white">
                <span className="text-5xl font-extrabold tracking-tight">$19</span>
                <span className="ml-1 text-sm font-semibold text-zinc-500">/month</span>
              </div>
              <ul className="mt-8 space-y-3 text-sm text-zinc-400">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> Unlimited site projects &amp; posts
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> Custom Subdomain (CNAME) setup
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> Headless REST API &amp; Webhooks
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-500">✔</span> Remove all EmbedCMS branding
                </li>
              </ul>
            </div>
            <Link href="/signup" className="mt-8 block w-full rounded-lg bg-emerald-500 py-2.5 text-center text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition">
              Select Pro Plan
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
