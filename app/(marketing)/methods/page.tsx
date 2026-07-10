import Link from "next/link";
import { PageHero, Section } from "@/components/marketing/ui";

const METHODS = [
  {
    badge: "METHOD 1",
    tint: "bg-[#f0fdf4] text-[#167a45] border-[#d3ead9]",
    title: "JavaScript snippet widget",
    desc: "The fastest way to embed your blog. Paste a 2-line snippet into any page — EmbedCMS handles routing, styling, categories, and search.",
    href: "/methods/js-widget",
    cta: "View widget docs & demo →",
  },
  {
    badge: "METHOD 2",
    tint: "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd]",
    title: "Headless JSON REST API",
    desc: "Fetch posts in raw JSON from our developer endpoint. Perfect for Next.js, Gatsby, or mobile apps — you keep complete design control.",
    href: "/methods/headless-api",
    cta: "View API docs & demo →",
  },
  {
    badge: "METHOD 3",
    tint: "bg-[#f0fdf4] text-[#167a45] border-[#d3ead9]",
    title: "Reverse proxy rewrites",
    desc: "Map your own path directly to EmbedCMS's server-rendered pages using Vercel rewrites or Nginx redirects. Best for search-engine crawlability.",
    href: "/methods/reverse-proxy",
    cta: "View proxy docs & demo →",
  },
  {
    badge: "METHOD 4",
    tint: "bg-[#fef3c7] text-[#b45309] border-[#f5d9a8]",
    title: "Webhooks & build triggers",
    desc: "Ping external servers or static hosting pipelines (Vercel, Netlify) to trigger automated rebuilds or revalidation whenever content changes.",
    href: "/methods/webhooks",
    cta: "View webhook docs & simulator →",
  },
];

export default function MethodsHub() {
  return (
    <>
      <PageHero
        label="Integration methods"
        title="Four ways to connect your CMS blog."
        subtitle="Choose the method that fits your tech stack — from a 2-minute script paste to custom headless API configurations."
      />
      <Section>
        <div className="grid gap-5 sm:grid-cols-2">
          {METHODS.map((m) => (
            <div
              key={m.badge}
              className="flex flex-col justify-between rounded-xl border border-[#e4e4e7] bg-white p-7 transition hover:border-[#c9c9cd]"
            >
              <div>
                <span className={`num mb-4 inline-block rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-[0.05em] ${m.tint}`}>
                  {m.badge}
                </span>
                <h3 className="text-[18px] font-bold text-[#18181b]">{m.title}</h3>
                <p className="mt-2 text-[14px] leading-[1.65] text-[#71717a]">{m.desc}</p>
              </div>
              <Link
                href={m.href}
                className="mt-6 text-[13px] font-semibold text-[#167a45] transition hover:text-[#0e5c33]"
              >
                {m.cta}
              </Link>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
