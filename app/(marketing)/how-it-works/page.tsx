import Link from "next/link";

export default function HowItWorks() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">How it works</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Publish content in three simple steps.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            EmbedCMS is built to minimize development friction. Configure your site, write your posts, and render them in minutes.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid gap-8 sm:grid-cols-3 mb-16">
          {[
            {
              step: "01",
              title: "Create Site & Get Key",
              desc: "Sign up and initialize your site project. You'll instantly receive a unique Public Key that authorizes your website to load your published posts."
            },
            {
              step: "02",
              title: "Write & Publish Posts",
              desc: "Use our distraction-free, rich editor interface to draft and organize blog articles, resources, tags, custom SEO slugs, and categories."
            },
            {
              step: "03",
              title: "Embed & Serve",
              desc: "Choose your integration method (Widget, Headless JSON API, or Reverse Proxy) to display live articles on your target domain instantly."
            }
          ].map((s) => (
            <div key={s.step} className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-8 hover:border-zinc-800 transition">
              <span className="text-2xl font-black text-emerald-500">{s.step}</span>
              <h3 className="text-lg font-bold text-white mt-4 mb-2">{s.title}</h3>
              <p className="text-sm leading-relaxed text-zinc-500">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA Banner */}
        <div className="rounded-2xl border border-zinc-900 bg-zinc-900/20 p-8 md:p-12 text-center max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-white mb-2">Start embedding in 2 minutes.</h2>
          <p className="text-sm text-zinc-400 mb-6">
            Create your account and initialize your first site blog project for free.
          </p>
          <Link href="/signup" className="rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition">
            Create Free Account
          </Link>
        </div>
      </div>
    </div>
  );
}
