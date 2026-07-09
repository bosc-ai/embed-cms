"use client";

import React, { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function WidgetDemo() {
  const searchParams = useSearchParams();
  const siteKey = searchParams.get("site") || "pub_demo";

  useEffect(() => {
    const s = document.createElement("script");
    s.src = "/embed.js";
    s.setAttribute("data-site", siteKey);
    s.setAttribute("data-target", "#embedcms-content");
    s.setAttribute("data-theme", "dark");
    s.setAttribute("data-accent", "#10b981");
    s.async = true;
    document.body.appendChild(s);

    return () => {
      document.body.removeChild(s);
    };
  }, [siteKey]);

  return (
    <div className="min-h-[300px]" id="embedcms-content">
      {/* Widget mounts here */}
    </div>
  );
}

export default function JsWidgetGuide() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="mb-16">
          <Link href="/methods" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
            &larr; Back to Methods
          </Link>
          <span className="block text-xs font-bold uppercase tracking-widest text-emerald-500 mt-4">METHOD 1: JAVASCRIPT WIDGET</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            JavaScript Snippet Integration
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-3xl">
            Copy and paste a simple 2-line HTML code block to mount a fully responsive, interactive blog on any page or CMS.
          </p>
        </div>

        {/* Documentation Section */}
        <section className="grid gap-12 md:grid-cols-2 items-start mb-16 border-t border-zinc-900 pt-16">
          <div className="space-y-6 text-zinc-400 leading-relaxed text-sm">
            <h2 className="text-xl font-bold text-white">How it Works</h2>
            <p>
              The widget loads a small, performance-optimized JavaScript file (`embed.js`) that queries the public REST API and builds an interactive blog grid directly inside your page&apos;s DOM.
            </p>

            <h2 className="text-xl font-bold text-white pt-4">Configuration Attributes</h2>
            <ul className="space-y-3">
              <li><strong>data-site</strong>: Your site&apos;s unique Public API Key (found in site settings).</li>
              <li><strong>data-target</strong>: CSS selector of the container element where the blog should render (e.g. `#embedcms-content`).</li>
              <li><strong>data-theme</strong>: Set layout color scheme: `light`, `dark`, or `auto` (detects user OS preference).</li>
              <li><strong>data-accent</strong>: Hex color override for active badges, links, and search focus states (e.g. `#10b981`).</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 mb-3">Installation Code</h3>
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-2xl">
              <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-red-500/30" />
                <span className="h-3 w-3 rounded-full bg-yellow-500/30" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/30" />
                <span className="ml-2 text-xs font-mono text-zinc-500">embed.html</span>
              </div>
              <pre className="overflow-x-auto p-6 text-[11px] leading-relaxed text-zinc-300 font-mono">
                <code>{`<!-- 1. Mount point container -->
<div id="embedcms-content"></div>

<!-- 2. JS widget script -->
<script
  src="https://embedcms.com/embed.js"
  data-site="YOUR_PUBLIC_KEY"
  data-target="#embedcms-content"
  data-theme="dark"
  data-accent="#10b981"
  defer
></script>`}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* Live Demo Section */}
        <section className="border-t border-zinc-900 pt-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-white">Live Interactive Widget Demo</h2>
            <p className="text-zinc-400 mt-2">The container below is being rendered live by our `embed.js` script.</p>
          </div>
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-6 md:p-8">
            <Suspense fallback={<div className="text-center text-zinc-500">Loading blog widget...</div>}>
              <WidgetDemo />
            </Suspense>
          </div>
        </section>
      </div>
    </div>
  );
}
