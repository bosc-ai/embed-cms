"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import CopyButton from "@/components/CopyButton";

const VERCEL_JSON = `{
  "rewrites": [
    { "source": "/blog", "destination": "https://embedcms.com/sites/YOUR_KEY/blog" },
    { "source": "/blog/:path*", "destination": "https://embedcms.com/sites/YOUR_KEY/blog/:path*" }
  ]
}`;

const NGINX_CONF = `location /blog/ {
  proxy_pass https://embedcms.com/sites/YOUR_KEY/blog/;
  proxy_set_header Host embedcms.com;
}`;

function ProxyIframe() {
  const searchParams = useSearchParams();
  const siteKey = searchParams.get("site") || "pub_demo";

  return (
    <iframe
      src={`/sites/${siteKey}/blog`}
      className="w-full h-[600px] border border-[#e4e4e7] rounded-b-xl bg-white"
    ></iframe>
  );
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-[10px] border border-[#e4e4e7] bg-white">
      <div className="flex items-center justify-between border-b border-[#ececec] bg-[#fafaf9] px-3.5 py-2">
        <span className="num text-[11px] text-[#a1a1aa]">{label}</span>
        <CopyButton
          text={code}
          label="copy"
          className="num cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold text-[#167a45] hover:text-[#0e5c33]"
        />
      </div>
      <pre className="m-0 overflow-x-auto p-4 num text-[12px] leading-[1.7] text-[#3f3f46]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function ReverseProxyGuide() {
  return (
    <>
      {/* Page title */}
      <section className="border-b border-[#ececec] px-6 pb-14 pt-16">
        <div className="mx-auto max-w-[1000px]">
          <Link href="/methods" className="text-[13px] font-semibold text-[#167a45] transition hover:text-[#0e5c33]">
            ← Back to methods
          </Link>
          <p className="ledger-label mt-5 text-[#167a45]">METHOD 3: REVERSE PROXY &amp; CNAME</p>
          <h1 className="mt-2 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[44px]">
            Reverse Proxy &amp; Custom Subdomain Rewrites
          </h1>
          <p className="mt-4 max-w-[640px] text-[17px] leading-[1.6] text-[#52525b]">
            Serve fully server-rendered (SSR), SEO-optimised blog pages directly from your primary domain at `/blog` or a custom subdomain like `blog.yourdomain.com`.
          </p>
        </div>
      </section>

      {/* Documentation Section */}
      <section className="border-b border-[#ececec] px-6 py-16">
        <div className="mx-auto grid max-w-[1000px] items-start gap-10 md:grid-cols-2">
          <div className="space-y-4 text-[14px] leading-[1.7] text-[#52525b]">
            <h2 className="text-[18px] font-bold text-[#18181b]">Why use a Reverse Proxy?</h2>
            <p>
              When using the JavaScript widget, search engines see an empty mount point container until JavaScript executes. By configuring a **Reverse Proxy**, your web server fetches pre-rendered HTML from EmbedCMS on the server side. Google crawls the page instantly, ranking it under your own domain.
            </p>

            <h2 className="pt-2 text-[18px] font-bold text-[#18181b]">Canonical URL Setting</h2>
            <p>
              To ensure search engines attribute SEO value to your domain (and not our proxy server), input your **Public Blog URL** (e.g. `https://yourdomain.com/blog`) in the Site Settings. EmbedCMS will automatically inject a self-referencing canonical tag onto all server-rendered pages.
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="mb-3 text-[13px] font-bold uppercase tracking-[0.06em] text-[#71717a]">Vercel Rewrites Setup (`vercel.json`)</h3>
              <CodeBlock label="vercel.json" code={VERCEL_JSON} />
            </div>

            <div>
              <h3 className="mb-3 text-[13px] font-bold uppercase tracking-[0.06em] text-[#71717a]">Nginx Proxy Configuration</h3>
              <CodeBlock label="nginx.conf" code={NGINX_CONF} />
            </div>
          </div>
        </div>
      </section>

      {/* Live Mock Frame Section */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-[1000px]">
          <div className="mb-10 text-center">
            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#18181b]">Live SSR Mock Viewer</h2>
            <p className="mt-2 text-[14px] text-[#71717a]">Below is a browser frame displaying the raw server-rendered SSR blog output for this project.</p>
          </div>

          <div className="mx-auto max-w-4xl">
            <div className="flex items-center gap-1.5 rounded-t-xl border border-b-0 border-[#e4e4e7] bg-[#fafaf9] px-4 py-3 num text-xs text-[#a1a1aa]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
              <span className="ml-4 flex-1 rounded border border-[#e4e4e7] bg-white px-4 py-1 text-center text-[#71717a]">
                https://yourdomain.com/blog
              </span>
            </div>
            <Suspense fallback={<div className="py-12 text-center text-[#a1a1aa]">Loading mock frame...</div>}>
              <ProxyIframe />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
