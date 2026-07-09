"use client";

import { useState } from "react";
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

  const widgetSnippet = `<div id="embedcms-content"></div>
<script
  src="${baseUrl}/embed.js"
  data-site="${publicKey}"
  data-target="#embedcms-content"
  defer
></script>`;

  const vercelRewriteSnippet = `{
  "rewrites": [
    { "source": "/blog", "destination": "${baseUrl}/sites/${publicKey}/blog" },
    { "source": "/blog/:path*", "destination": "${baseUrl}/sites/${publicKey}/blog/:path*" }
  ]
}`;

  return (
    <div className="card card-pad space-y-5">
      <div>
        <h3 className="font-semibold text-zinc-900">🔍 Verify Site Connection</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Paste the URL of your live website to check if EmbedCMS is properly connected.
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
            <div className="space-y-3">
              <p className="font-bold text-sm text-red-800">Connection not detected</p>
              <p className="text-zinc-600 leading-relaxed">{result.error}</p>

              <div className="rounded-lg border border-zinc-200 bg-white p-3 text-zinc-700 space-y-3">
                <p className="font-semibold text-xs text-zinc-800">How to connect your website:</p>

                {/* Method 1: JS Widget */}
                <details className="group">
                  <summary className="cursor-pointer text-xs font-semibold text-zinc-700 hover:text-brand">
                    Method 1: JavaScript Widget (Works everywhere)
                  </summary>
                  <div className="mt-2 space-y-2 pl-3 border-l-2 border-green-200">
                    <p className="text-[11px] text-zinc-500 leading-relaxed">
                      Paste this snippet in your website&apos;s HTML where you want the blog to appear.
                      Works on WordPress, Webflow, Wix, Squarespace, Shopify, or any custom HTML page.
                    </p>
                    <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-[10px] font-mono text-zinc-300 leading-relaxed">
                      <code>{widgetSnippet}</code>
                    </pre>
                    <p className="text-[10px] text-amber-600">
                      ⚠️ SEO Note: Client-side rendered. Search engines must execute JavaScript to index content.
                    </p>
                  </div>
                </details>

                {/* Method 2: Vercel Reverse Proxy */}
                <details className="group">
                  <summary className="cursor-pointer text-xs font-semibold text-zinc-700 hover:text-brand">
                    Method 2: Vercel Reverse Proxy (Best for SEO — Recommended)
                  </summary>
                  <div className="mt-2 space-y-2 pl-3 border-l-2 border-sky-200">
                    <p className="text-[11px] text-zinc-500 leading-relaxed">
                      If your site is deployed on Vercel, add a <code className="bg-zinc-100 px-1 rounded">vercel.json</code> file
                      at the project root with these rewrites. This serves fully pre-rendered, SEO-friendly HTML pages
                      under your own domain at <code className="bg-zinc-100 px-1 rounded">/blog/*</code>.
                    </p>
                    <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-[10px] font-mono text-zinc-300 leading-relaxed">
                      <code>{vercelRewriteSnippet}</code>
                    </pre>
                    <p className="text-[10px] text-green-700">
                      ✅ SEO: Server-side rendered. Instantly crawlable by all search engines.
                    </p>
                    <p className="text-[10px] text-amber-600">
                      ⚠️ Important: If you have a local <code className="bg-zinc-100 px-1 rounded">app/blog/page.tsx</code> route in your Next.js project,
                      delete or rename it — local routes take priority over vercel.json rewrites.
                    </p>
                  </div>
                </details>

                {/* Method 3: Headless API */}
                <details className="group">
                  <summary className="cursor-pointer text-xs font-semibold text-zinc-700 hover:text-brand">
                    Method 3: Headless JSON API (Full control)
                  </summary>
                  <div className="mt-2 space-y-2 pl-3 border-l-2 border-amber-200">
                    <p className="text-[11px] text-zinc-500 leading-relaxed">
                      Fetch your posts as JSON and render them with your own frontend stack (React, Vue, Svelte, etc).
                    </p>
                    <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-3 text-[10px] font-mono text-zinc-300 leading-relaxed">
                      <code>{`GET ${baseUrl}/api/v1/posts?key=${publicKey}

// Response: { posts: [...], total: N }`}</code>
                    </pre>
                    <p className="text-[10px] text-zinc-500">
                      SEO depends on your stack. Use Server Components (Next.js) or SSR for best results.
                    </p>
                  </div>
                </details>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
