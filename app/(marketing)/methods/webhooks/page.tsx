"use client";

import React, { useState } from "react";
import Link from "next/link";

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
    setPayloadColor("text-emerald-400 font-bold");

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
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="mb-16">
          <Link href="/methods" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
            &larr; Back to Methods
          </Link>
          <span className="block text-xs font-bold uppercase tracking-widest text-emerald-500 mt-4">METHOD 4: WEBHOOKS &amp; BUILD TRIGGERS</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Webhooks &amp; Deploy Trigger Setup
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-3xl">
            Trigger external server scripts, rebuild production static bundles (Vercel, Netlify), or purge on-demand caches whenever a post changes.
          </p>
        </div>

        {/* Documentation Section */}
        <section className="grid gap-12 md:grid-cols-2 items-start mb-16 border-t border-zinc-900 pt-16">
          <div className="space-y-6 text-zinc-400 leading-relaxed text-sm">
            <h2 className="text-xl font-bold text-white">How Webhooks Work</h2>
            <p>
              When you save or delete a post, EmbedCMS triggers a non-blocking POST request to the **Webhook URL** specified in your site settings. This request contains a JSON payload detailing the change event, allowing your server to take immediate action (such as rebuilding static assets).
            </p>

            <h2 className="text-xl font-bold text-white pt-4">Vercel Deploy Hook Setup</h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>Go to your project dashboard on Vercel and navigate to <strong>Settings &gt; Git &gt; Deploy Hooks</strong>.</li>
              <li>Create a new deploy hook, name it (e.g. `embedcms-deploy`), and select the target build branch.</li>
              <li>Copy the generated unique HTTP POST URL.</li>
              <li>In your EmbedCMS dashboard, paste this URL into the <strong>Webhook URL</strong> input inside your Site Settings, and save.</li>
            </ol>
          </div>

          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400">Webhook Event Triggers</h3>
            <p className="text-zinc-500 text-sm leading-relaxed">
              We fire events on the following hooks:
            </p>
            <ul className="space-y-2 text-sm text-zinc-400">
              <li><code className="text-emerald-400 font-semibold bg-zinc-900 px-2 py-0.5 rounded text-xs">post.saved</code>: Fired whenever a draft or published post is created, modified, or saved.</li>
              <li><code className="text-emerald-400 font-semibold bg-zinc-900 px-2 py-0.5 rounded text-xs">post.deleted</code>: Fired when an article is permanently removed from the CMS database.</li>
            </ul>
          </div>
        </section>

        {/* Interactive Simulator Section */}
        <section className="border-t border-zinc-900 pt-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-white">Interactive Webhook &amp; Deploy Simulator</h2>
            <p className="text-zinc-400 mt-2">Click the button to simulate a writer saving an article inside EmbedCMS and Vercel starting a production deploy run.</p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2">
            {/* Event Trigger & JSON Payload */}
            <div>
              <h3 className="text-base font-bold text-white mb-4">1. Trigger Event</h3>
              <button
                onClick={handleSimulate}
                disabled={isRunning}
                className="rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition disabled:opacity-50"
              >
                ⚡ Save Post &amp; Fire Webhook
              </button>

              <h4 className="text-sm font-semibold text-zinc-400 mt-8 mb-2">Webhook POST Body</h4>
              <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-2xl">
                <pre className="overflow-x-auto p-5 text-[10px] leading-relaxed text-zinc-300 font-mono">
                  <code className={payloadColor}>{`{
  "event": "post.saved",
  "timestamp": "2026-07-08T13:26:00Z",
  "post": {
    "title": "Configuring Webhooks on Static Sites",
    "slug": "configuring-webhooks-on-static-sites",
    "status": "published",
    "type": "blog"
  }
}`}</code>
                </pre>
              </div>
            </div>

            {/* Terminal View */}
            <div>
              <h3 className="text-base font-bold text-white mb-4">2. Web Server Deploy Logs</h3>
              <div className="bg-black border border-zinc-800 rounded-xl p-5 font-mono text-xs text-emerald-500 h-[260px] overflow-y-auto space-y-1">
                {logs.map((log, idx) => (
                  <div key={idx}>{log}</div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
