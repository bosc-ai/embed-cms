"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function ProxyIframe() {
  const searchParams = useSearchParams();
  const siteKey = searchParams.get("site") || "pub_demo";

  return (
    <iframe
      src={`/sites/${siteKey}/blog`}
      className="w-full h-[600px] border border-zinc-800 rounded-b-xl bg-white"
    ></iframe>
  );
}

export default function ReverseProxyGuide() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="mb-16">
          <Link href="/methods" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
            &larr; Back to Methods
          </Link>
          <span className="block text-xs font-bold uppercase tracking-widest text-emerald-500 mt-4">METHOD 3: REVERSE PROXY &amp; CNAME</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Reverse Proxy &amp; Custom Subdomain Rewrites
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-3xl">
            Serve fully server-rendered (SSR), SEO-optimised blog pages directly from your primary domain at `/blog` or a custom subdomain like `blog.yourdomain.com`.
          </p>
        </div>

        {/* Documentation Section */}
        <section className="grid gap-12 md:grid-cols-2 items-start mb-16 border-t border-zinc-900 pt-16">
          <div className="space-y-6 text-zinc-400 leading-relaxed text-sm">
            <h2 className="text-xl font-bold text-white">Why use a Reverse Proxy?</h2>
            <p>
              When using the JavaScript widget, search engines see an empty mount point container until JavaScript executes. By configuring a **Reverse Proxy**, your web server fetches pre-rendered HTML from EmbedCMS on the server side. Google crawls the page instantly, ranking it under your own domain.
            </p>

            <h2 className="text-xl font-bold text-white pt-4">Canonical URL Setting</h2>
            <p>
              To ensure search engines attribute SEO value to your domain (and not our proxy server), input your **Public Blog URL** (e.g. `https://yourdomain.com/blog`) in the Site Settings. EmbedCMS will automatically inject a self-referencing canonical tag onto all server-rendered pages.
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 mb-3">Vercel Rewrites Setup (`vercel.json`)</h3>
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-2xl">
                <pre className="overflow-x-auto p-5 text-[10px] leading-relaxed text-zinc-300 font-mono">
                  <code>{`{
  "rewrites": [
    { "source": "/blog", "destination": "https://embedcms.com/sites/YOUR_KEY/blog" },
    { "source": "/blog/:path*", "destination": "https://embedcms.com/sites/YOUR_KEY/blog/:path*" }
  ]
}`}</code>
                </pre>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 mb-3">Nginx Proxy Configuration</h3>
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-2xl">
                <pre className="overflow-x-auto p-5 text-[10px] leading-relaxed text-zinc-300 font-mono">
                  <code>{`location /blog/ {
  proxy_pass https://embedcms.com/sites/YOUR_KEY/blog/;
  proxy_set_header Host embedcms.com;
}`}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* Live Mock Frame Section */}
        <section className="border-t border-zinc-900 pt-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-white">Live SSR Mock Viewer</h2>
            <p className="text-zinc-400 mt-2">Below is a browser frame displaying the raw server-rendered SSR blog output for this project.</p>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="background-zinc-900 bg-zinc-900 border border-zinc-800 border-b-0 rounded-t-xl px-4 py-3 flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500/40" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/40" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/40" />
              <span className="ml-4 bg-zinc-950 border border-zinc-800 rounded px-4 py-1 text-zinc-500 flex-1 text-center">
                https://yourdomain.com/blog
              </span>
            </div>
            <Suspense fallback={<div className="text-center text-zinc-500 py-12">Loading mock frame...</div>}>
              <ProxyIframe />
            </Suspense>
          </div>
        </section>
      </div>
    </div>
  );
}
