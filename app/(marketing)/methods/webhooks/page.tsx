"use client";

import React, { useState } from "react";
import Link from "next/link";
import CopyButton from "@/components/CopyButton";

const PAYLOAD = `{
  "event": "post.saved",
  "timestamp": "2026-07-08T13:26:00Z",
  "post": {
    "title": "Configuring Webhooks on Static Sites",
    "slug": "configuring-webhooks-on-static-sites",
    "status": "published",
    "type": "blog"
  }
}`;

export default function WebhooksGuide() {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    "--- Webhook build trigger terminal ---",
    "[Idle] Waiting for trigger..."
  ]);
  const [payloadColor, setPayloadColor] = useState("");

  const logLines = [
    "[18:42:01] ⚡ Webhook trigger received: event=post.saved",
    "[18:42:02] 🔍 Queueing production build for static-site",
    "[18:42:03] 📦 Cloning github.com/user/project:main...",
    "[18:42:05] 🔧 Installing project node modules...",
    "[18:42:08] 🚀 Running command: 'npm run build'...",
    "[18:42:10]    ▲ Next.js 16.2.9 compiling layout templates",
    "[18:42:12]    ✓ Static HTML pages generated successfully",
    "[18:42:14]    ✓ Static API cache revalidated for '/blog/configuring-webhooks-on-static-sites'",
    "[18:42:16] 🎉 Deployment finished! Build active on yourdomain.com."
  ];

  const handleSimulate = () => {
    setIsRunning(true);
    setLogs([]);
    setPayloadColor("text-[#167a45] font-bold");

    let index = 0;
    const interval = setInterval(() => {
      if (index < logLines.length) {
        setLogs((prev) => [...prev, logLines[index]]);
        index++;
      } else {
        clearInterval(interval);
        setIsRunning(false);
        setPayloadColor("");
      }
    }, 1000);
  };

  return (
    <>
      {/* Page title */}
      <section className="border-b border-[#ececec] px-6 pb-14 pt-16">
        <div className="mx-auto max-w-[1000px]">
          <Link href="/methods" className="text-[13px] font-semibold text-[#167a45] transition hover:text-[#0e5c33]">
            &larr; Back to Methods
          </Link>
          <p className="ledger-label mt-5 text-[#167a45]">METHOD 4: WEBHOOKS &amp; BUILD TRIGGERS</p>
          <h1 className="mt-2 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[44px]">
            Webhooks &amp; Deploy Trigger Setup
          </h1>
          <p className="mt-4 max-w-3xl text-[17px] leading-[1.6] text-[#52525b]">
            Trigger external server scripts, rebuild production static bundles (Vercel, Netlify), or purge on-demand caches whenever a post changes.
          </p>
        </div>
      </section>

      {/* Documentation Section */}
      <section className="border-b border-[#ececec] px-6 py-16">
        <div className="mx-auto grid max-w-[1000px] items-start gap-12 md:grid-cols-2">
          <div className="space-y-6 text-[14px] leading-[1.7] text-[#52525b]">
            <h2 className="text-[18px] font-bold text-[#18181b]">How Webhooks Work</h2>
            <p>
              When you save or delete a post, EmbedCMS triggers a non-blocking POST request to the **Webhook URL** specified in your site settings. This request contains a JSON payload detailing the change event, allowing your server to take immediate action (such as rebuilding static assets).
            </p>

            <h2 className="pt-4 text-[18px] font-bold text-[#18181b]">Vercel Deploy Hook Setup</h2>
            <ol className="list-decimal space-y-2 pl-5">
              <li>Go to your project dashboard on Vercel and navigate to <strong className="font-semibold text-[#3f3f46]">Settings &gt; Git &gt; Deploy Hooks</strong>.</li>
              <li>Create a new deploy hook, name it (e.g. `embedcms-deploy`), and select the target build branch.</li>
              <li>Copy the generated unique HTTP POST URL.</li>
              <li>In your EmbedCMS dashboard, paste this URL into the <strong className="font-semibold text-[#3f3f46]">Webhook URL</strong> input inside your Site Settings, and save.</li>
            </ol>
          </div>

          <div className="space-y-6">
            <h3 className="ledger-label text-[#a1a1aa]">Webhook Event Triggers</h3>
            <p className="text-[14px] leading-[1.7] text-[#71717a]">
              We fire events on the following hooks:
            </p>
            <ul className="space-y-2 text-[14px] text-[#52525b]">
              <li><code className="num rounded border border-[#d3ead9] bg-[#f0fdf4] px-2 py-0.5 text-[12px] font-semibold text-[#167a45]">post.saved</code>: Fired whenever a draft or published post is created, modified, or saved.</li>
              <li><code className="num rounded border border-[#d3ead9] bg-[#f0fdf4] px-2 py-0.5 text-[12px] font-semibold text-[#167a45]">post.deleted</code>: Fired when an article is permanently removed from the CMS database.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Interactive Simulator Section */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-[1000px]">
          <div className="mb-10 text-center">
            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#18181b]">Interactive Webhook &amp; Deploy Simulator</h2>
            <p className="mt-2 text-[14px] text-[#71717a]">Click the button to simulate a writer saving an article inside EmbedCMS and Vercel starting a production deploy run.</p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2">
            {/* Event Trigger & JSON Payload */}
            <div>
              <h3 className="mb-4 text-[15px] font-bold text-[#18181b]">1. Trigger Event</h3>
              <button
                onClick={handleSimulate}
                disabled={isRunning}
                className="rounded-lg bg-brand px-6 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#1c8a4e] disabled:opacity-50"
              >
                ⚡ Save Post &amp; Fire Webhook
              </button>

              <h4 className="mb-2 mt-8 text-[13px] font-semibold text-[#52525b]">Webhook POST Body</h4>
              <div className="overflow-hidden rounded-[10px] border border-[#e4e4e7] bg-white">
                <div className="flex items-center justify-between border-b border-[#ececec] bg-[#fafaf9] px-3.5 py-2">
                  <span className="num text-[11px] text-[#a1a1aa]">payload.json</span>
                  <CopyButton
                    text={PAYLOAD}
                    label="copy"
                    className="num cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold text-[#167a45] hover:text-[#0e5c33]"
                  />
                </div>
                <pre className="m-0 overflow-x-auto p-4 num text-[11px] leading-[1.7] text-[#3f3f46]">
                  <code className={payloadColor}>{PAYLOAD}</code>
                </pre>
              </div>
            </div>

            {/* Terminal View */}
            <div>
              <h3 className="mb-4 text-[15px] font-bold text-[#18181b]">2. Web Server Deploy Logs</h3>
              <div className="overflow-hidden rounded-xl border border-[#27272a] bg-[#18181b]">
                <div className="flex items-center gap-2 border-b border-[#27272a] bg-[#0f0f11] px-3.5 py-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3f3f46]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3f3f46]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3f3f46]" />
                  <span className="num ml-2 text-[11px] text-[#71717a]">deploy.log</span>
                </div>
                <div className="num h-[260px] space-y-1 overflow-y-auto p-5 text-xs text-emerald-400">
                  {logs.map((log, idx) => (
                    <div key={idx}>{log}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
