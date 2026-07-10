"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

function ResourcesWidget() {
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

  return <div className="min-h-[400px]" id="embedcms-content" />;
}

export default function Resources() {
  return (
    <>
      <section className="border-b border-[#ececec] px-6 pb-14 pt-20 text-center sm:pt-24">
        <div className="mx-auto max-w-[760px]">
          <p className="ledger-label text-[#167a45]">Resources &amp; articles</p>
          <h1 className="mt-3 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[46px]">
            Guides, logs and updates from EmbedCMS.
          </h1>
          <p className="mx-auto mt-5 max-w-[580px] text-[17px] leading-[1.6] text-[#52525b]">
            Learn how to integrate headless content, connect webhooks, and optimize blog SEO.
          </p>
        </div>
      </section>
      <section className="px-6 py-16">
        <div className="mx-auto max-w-[1000px] rounded-2xl border border-[#e4e4e7] bg-white p-6 md:p-8">
          <Suspense fallback={<div className="text-center text-[15px] text-[#a1a1aa]">Loading resources…</div>}>
            <ResourcesWidget />
          </Suspense>
        </div>
      </section>
    </>
  );
}
