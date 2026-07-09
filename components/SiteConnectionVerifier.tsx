"use client";

import { useState } from "react";
import {
  MagnifyingGlassIcon,
  WrenchIcon,
  LightbulbIcon,
  QuestionIcon,
} from "@phosphor-icons/react/dist/ssr";
import { verifySiteConnectionAction } from "@/lib/actions";

type VerifyResult = {
  ok: boolean;
  message?: string;
  error?: string;
};

export default function SiteConnectionVerifier({
  siteId,
  publicKey,
  baseUrl,
  domain,
}: {
  siteId: string;
  publicKey: string;
  baseUrl: string;
  domain?: string | null;
}) {
  const [url, setUrl] = useState(domain ? `https://${domain}` : "");
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    setVerifying(true);
    setResult(null);
    try {
      const res = await verifySiteConnectionAction(siteId, url);
      setResult(res.ok ? { ok: true, message: res.message } : { ok: false, error: res.error });
    } catch (err) {
      setResult({
        ok: false,
        error: `Could not reach verification server: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setVerifying(false);
    }
  };

  const widgetSnippet = `<div id="cms-blog-list" class="blog-grid" data-cms="blog-list"></div>
<template id="blog-card-template">
  <a href="" class="blog-card" data-cms="card">
    <div class="blog-card-media" data-cms="card-image"></div>
    <div class="blog-card-body">
      <div class="blog-card-meta">
        <span class="cat" data-cms="card-category"></span>
        <span class="dot"></span>
        <span class="date" data-cms="card-date"></span>
      </div>
      <h2 class="blog-card-title" data-cms="card-title"></h2>
      <p class="blog-card-excerpt" data-cms="card-excerpt"></p>
      <span class="blog-card-readmore">Read article →</span>
    </div>
  </a>
</template>

<article id="cms-blog-post" class="blog-post" hidden data-cms="blog-post">
  <div class="container">
    <div class="blog-post-inner">
      <div style="margin-bottom: 24px;">
        <a href="#" class="ecms-back" data-cms="back-link">← All blogs</a>
      </div>
      <div class="blog-card-meta">
        <span class="cat" data-cms="post-category"></span>
        <span class="dot"></span>
        <span class="date" data-cms="post-date"></span>
      </div>
      <h1 class="page-hero-title" data-cms="post-title"></h1>
      <div class="blog-post-prose" data-cms="post-body"></div>
    </div>
  </div>
</article>

<script
  src="${baseUrl}/embed.js"
  data-site="${publicKey}"
  defer
></script>`;

  const nextJsRouteExample = `// app/blog/page.tsx (Next.js App Router)
import { notFound } from "next/navigation";
import { CMSBlogIndex } from "@/components/CMSBlog";

export default async function BlogPage() {
  const res = await fetch("${baseUrl}/api/v1/posts?site=${publicKey}&type=blog", {
    next: { revalidate: 60 }
  });
  if (!res.ok) notFound();
  const data = await res.json();
  
  return <CMSBlogIndex site={data.site} posts={data.posts} contentType="blog" basePath="/blog" />;
}`;

  return (
    <div className="space-y-6">
      {/* Verification Card */}
      <div className="card card-pad space-y-5">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-zinc-900">
            <MagnifyingGlassIcon size={18} className="text-brand" /> Verify Site Connection
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Enter the website address where your blog is running to verify connectivity.
          </p>
        </div>

        <form onSubmit={handleVerify} className="flex gap-2">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            placeholder="https://mywebsite.com"
            className="input flex-1 text-sm py-2 px-3"
          />
          <button
            type="submit"
            disabled={verifying || !url}
            className="btn btn-primary py-2 px-4 text-sm shrink-0"
          >
            {verifying ? "Checking…" : "Verify connection"}
          </button>
        </form>

        {result && (
          <div
            className={`rounded-xl p-4 text-xs border ${
              result.ok
                ? "bg-green-50 border-green-200 text-green-700"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {result.ok ? (
              <div className="space-y-1">
                <p className="font-bold text-sm">{result.message}</p>
                <p className="text-green-600">
                  Your site is correctly connected to EmbedCMS. Blog content will render automatically on your website.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="font-bold text-sm text-red-800">Connection check failed</p>
                <p className="text-zinc-600 leading-relaxed">{result.error}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Integration Guide Card */}
      <div className="card card-pad space-y-4">
        <h3 className="flex items-center gap-2 font-semibold text-zinc-900">
          <WrenchIcon size={18} className="text-brand" /> Integration Setup Guide
        </h3>
        <p className="text-xs text-zinc-500">
          Choose the connection method that best fits your website development stack:
        </p>

        <div className="rounded-lg border border-zinc-200 bg-white p-3 text-zinc-700 space-y-3">
          {/* Method 1: Next.js SSR */}
          <details className="group" open>
            <summary className="cursor-pointer text-xs font-semibold text-zinc-800 hover:text-brand flex justify-between items-center select-none">
              <span>Method 1: Next.js SSR Integration (Best for SEO - Recommended)</span>
              <span className="text-zinc-400 group-open:rotate-180 transition">▼</span>
            </summary>
            <div className="mt-2 space-y-2 pl-3 border-l-2 border-green-300">
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                If your site is built with Next.js, fetch content on the server using our endpoints. This renders fully pre-rendered, crawlable HTML instantly.
              </p>
              <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-[10px] font-mono text-zinc-300 leading-relaxed">
                <code>{nextJsRouteExample}</code>
              </pre>
              <p className="flex items-start gap-1.5 text-[10px] text-zinc-500">
                <LightbulbIcon size={13} weight="fill" className="mt-px shrink-0 text-amber-500" />
                <span>Tip: Copy the pre-built SSR dynamic routes from your <strong>Headless API</strong> documentation tab!</span>
              </p>
            </div>
          </details>

          {/* Method 2: JS Widget with Templates */}
          <details className="group">
            <summary className="cursor-pointer text-xs font-semibold text-zinc-800 hover:text-brand flex justify-between items-center select-none">
              <span>Method 2: JS Widget with Custom Templates (For Static HTML/Webflow)</span>
              <span className="text-zinc-400 group-open:rotate-180 transition">▼</span>
            </summary>
            <div className="mt-2 space-y-2 pl-3 border-l-2 border-sky-300">
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Paste these templates in your HTML. The widget script will auto-detect your structure, clone the tags, and bind content to your exact styles!
              </p>
              <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-[10px] font-mono text-zinc-300 leading-relaxed">
                <code>{widgetSnippet}</code>
              </pre>
            </div>
          </details>

          {/* Method 3: Headless REST API */}
          <details className="group">
            <summary className="cursor-pointer text-xs font-semibold text-zinc-800 hover:text-brand flex justify-between items-center select-none">
              <span>Method 3: Direct JSON API (For custom developers)</span>
              <span className="text-zinc-400 group-open:rotate-180 transition">▼</span>
            </summary>
            <div className="mt-2 space-y-2 pl-3 border-l-2 border-amber-300">
              <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-[10px] font-mono text-zinc-300 leading-relaxed">
                <code>{`GET ${baseUrl}/api/v1/posts?site=${publicKey}`}</code>
              </pre>
            </div>
          </details>
        </div>
      </div>

      {/* Troubleshooting FAQs */}
      <div className="card card-pad space-y-4">
        <h3 className="flex items-center gap-2 font-semibold text-zinc-900 font-sans">
          <QuestionIcon size={18} className="text-brand" /> Troubleshooting FAQs
        </h3>
        
        <div className="divide-y divide-zinc-100 text-xs">
          <details className="py-3 cursor-pointer group outline-none">
            <summary className="font-semibold text-zinc-800 flex justify-between items-center select-none">
              <span>Why does my status show &quot;Unverified&quot; in the dashboard?</span>
              <span className="text-zinc-400 group-open:rotate-180 transition">▼</span>
            </summary>
            <p className="mt-2 text-zinc-500 leading-relaxed">
              Your site is marked as Unverified until you deploy the integration files to your production website and run the connection test using the <strong>Verify connection</strong> input at the top of this page.
            </p>
          </details>

          <details className="py-3 cursor-pointer group outline-none">
            <summary className="font-semibold text-zinc-800 flex justify-between items-center select-none">
              <span>I connected the vercel.json file, but why is the layout overlapping?</span>
              <span className="text-zinc-400 group-open:rotate-180 transition">▼</span>
            </summary>
            <p className="mt-2 text-zinc-500 leading-relaxed">
              If you have local routes (like <code className="bg-zinc-100 px-1 rounded">/blog/page.tsx</code>), Next.js local routing takes priority over <code className="bg-zinc-100 px-1 rounded">vercel.json</code> path rewrites. To fix layout formatting and enable native integration, clear the rewrites in your <code className="bg-zinc-100 px-1 rounded">vercel.json</code> file and use the native SSR page templates provided in this guide instead.
            </p>
          </details>

          <details className="py-3 cursor-pointer group outline-none">
            <summary className="font-semibold text-zinc-800 flex justify-between items-center select-none">
              <span>Can I test verification against my local development environment?</span>
              <span className="text-zinc-400 group-open:rotate-180 transition">▼</span>
            </summary>
            <p className="mt-2 text-zinc-500 leading-relaxed">
              Yes! You can run <code className="bg-zinc-100 px-1 rounded">npm run dev</code> on your local computer, input <code className="bg-zinc-100 px-1 rounded">http://localhost:3000</code> or your exact local address in the verifier, and run verification. Our system will test connectivity immediately.
            </p>
          </details>
        </div>
      </div>
    </div>
  );
}
