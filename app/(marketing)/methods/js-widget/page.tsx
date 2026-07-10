"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

const INSTALL = `<!-- 1. Mount point container -->
<div id="embedcms-content"></div>

<!-- 2. JS widget script -->
<script
  src="https://cms.serves.in/embed.js"
  data-site="YOUR_PUBLIC_KEY"
  data-target="#embedcms-content"
  data-theme="light"
  data-accent="#22a45d"
  defer
></script>`;

function WidgetDemo() {
  const searchParams = useSearchParams();
  const siteKey = searchParams.get("site") || "pub_demo";

  useEffect(() => {
    const s = document.createElement("script");
    s.src = "/embed.js";
    s.setAttribute("data-site", siteKey);
    s.setAttribute("data-target", "#embedcms-content");
    s.setAttribute("data-theme", "light");
    s.setAttribute("data-accent", "#22a45d");
    s.async = true;
    document.body.appendChild(s);
    return () => {
      document.body.removeChild(s);
    };
  }, [siteKey]);

  return <div className="min-h-[300px]" id="embedcms-content" />;
}

function Ic({ children }: { children: React.ReactNode }) {
  return (
    <code className="num rounded bg-[#f4f4f5] px-1.5 py-0.5 text-[12px] text-[#3f3f46]">
      {children}
    </code>
  );
}

export default function JsWidgetGuide() {
  return (
    <>
      <section className="border-b border-[#ececec] px-6 pb-14 pt-16">
        <div className="mx-auto max-w-[1000px]">
          <Link href="/methods" className="text-[13px] font-semibold text-[#167a45] transition hover:text-[#0e5c33]">
            ← Back to methods
          </Link>
          <p className="ledger-label mt-5 text-[#167a45]">Method 1 · JavaScript widget</p>
          <h1 className="mt-2 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[44px]">
            JavaScript snippet integration
          </h1>
          <p className="mt-4 max-w-[640px] text-[17px] leading-[1.6] text-[#52525b]">
            Copy and paste a simple 2-line HTML block to mount a fully responsive, interactive blog
            on any page or CMS.
          </p>
        </div>
      </section>

      <section className="border-b border-[#ececec] px-6 py-16">
        <div className="mx-auto grid max-w-[1000px] items-start gap-10 md:grid-cols-2">
          <div className="space-y-4 text-[14px] leading-[1.7] text-[#52525b]">
            <h2 className="text-[18px] font-bold text-[#18181b]">How it works</h2>
            <p>
              The widget loads a small, performance-optimized JavaScript file (<Ic>embed.js</Ic>)
              that queries the public REST API and builds an interactive blog grid directly inside
              your page&apos;s DOM.
            </p>
            <h2 className="pt-2 text-[18px] font-bold text-[#18181b]">Configuration attributes</h2>
            <ul className="space-y-2.5">
              <li>
                <Ic>data-site</Ic> — your site&apos;s unique public API key (found in site settings).
              </li>
              <li>
                <Ic>data-target</Ic> — CSS selector of the container the blog renders into (e.g.{" "}
                <Ic>#embedcms-content</Ic>).
              </li>
              <li>
                <Ic>data-theme</Ic> — layout color scheme: <Ic>light</Ic>, <Ic>dark</Ic>, or{" "}
                <Ic>auto</Ic>.
              </li>
              <li>
                <Ic>data-accent</Ic> — hex color override for badges, links, and search focus (e.g.{" "}
                <Ic>#22a45d</Ic>).
              </li>
            </ul>
          </div>

          <div>
            <p className="ledger-label mb-3 text-[#a1a1aa]">Installation code</p>
            <div className="overflow-hidden rounded-[10px] border border-[#e4e4e7] bg-white">
              <div className="flex items-center gap-2 border-b border-[#ececec] bg-[#fafaf9] px-3.5 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="num ml-2 text-[11px] text-[#a1a1aa]">embed.html</span>
              </div>
              <pre className="m-0 overflow-x-auto p-4 num text-[11.5px] leading-[1.7] text-[#3f3f46]">
                <code>{INSTALL}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-[1000px]">
          <div className="mb-8 text-center">
            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#18181b]">
              Live interactive widget demo
            </h2>
            <p className="mt-2 text-[14px] text-[#71717a]">
              The container below is rendered live by our <Ic>embed.js</Ic> script.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4e4e7] bg-white p-6 md:p-8">
            <Suspense fallback={<div className="text-center text-[15px] text-[#a1a1aa]">Loading blog widget…</div>}>
              <WidgetDemo />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
