"use client";

import React, { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

function ResourcesWidget() {
  const searchParams = useSearchParams();
  const siteKey = searchParams.get("site") || "pub_demo";

  useEffect(() => {
    // Append the embed.js script to the document body
    const s = document.createElement("script");
    s.src = "/embed.js";
    s.setAttribute("data-site", siteKey);
    s.setAttribute("data-target", "#embedcms-content");
    s.setAttribute("data-theme", "dark");
    s.setAttribute("data-accent", "#10b981");
    s.async = true;
    document.body.appendChild(s);

    return () => {
      // Clean up the script when page unmounts
      document.body.removeChild(s);
    };
  }, [siteKey]);

  return (
    <div className="min-h-[400px]" id="embedcms-content">
      {/* Widget mounts here */}
    </div>
  );
}

export default function Resources() {
  return (
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-500">Resources &amp; Articles</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Guides, logs and updates from EmbedCMS.
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-2xl mx-auto">
            Learn how to integrate headless content, connect webhooks, and optimize blog SEO.
          </p>
        </div>

        {/* Widget container */}
        <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-6 md:p-8">
          <Suspense fallback={<div className="text-center text-zinc-500">Loading blog resources...</div>}>
            <ResourcesWidget />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
