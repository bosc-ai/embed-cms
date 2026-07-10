import { PageHero, Section } from "@/components/marketing/ui";

const CASES = [
  {
    badge: "NEXT.JS HEADLESS",
    title: "How SheetPilot built their headless API blog in 4 hours",
    desc: "SheetPilot, a Google Sheets automation platform, wanted a blog that looked native inside their Next.js website. Rather than spinning up a heavy WordPress server, they integrated EmbedCMS's Headless JSON REST API. Their frontend fetches posts on-demand and renders them with styled Tailwind elements.",
    result: "100% design alignment · 0 server overhead",
  },
  {
    badge: "STATIC SITE REBUILDS",
    title: "How Acme Spices automated static Vercel redeploys",
    desc: "Acme Spices hosts a fast, static landing page on Vercel. They needed non-technical writers to publish spice guides without touching code. We integrated EmbedCMS's Vercel webhook deploy trigger — whenever writers save a post, a Vercel build is triggered, updating the live site instantly.",
    result: "Auto-rebuilding static pages · 1.2s page loads",
  },
];

export default function CaseStudies() {
  return (
    <>
      <PageHero
        label="Case studies"
        title="Empowering websites worldwide."
        subtitle="Read how businesses and developers integrated EmbedCMS to publish articles seamlessly to their own layouts."
      />
      <Section>
        <div className="grid gap-5 sm:grid-cols-2">
          {CASES.map((c) => (
            <div
              key={c.title}
              className="flex flex-col justify-between rounded-xl border border-[#e4e4e7] bg-white p-7 transition hover:border-[#c9c9cd]"
            >
              <div>
                <span className="num mb-4 inline-block rounded-full border border-[#d3ead9] bg-[#f0fdf4] px-2.5 py-1 text-[10px] font-bold tracking-[0.05em] text-[#167a45]">
                  {c.badge}
                </span>
                <h3 className="text-[18px] font-bold leading-[1.3] text-[#18181b]">{c.title}</h3>
                <p className="mt-3 text-[14px] leading-[1.65] text-[#71717a]">{c.desc}</p>
              </div>
              <div className="mt-6 border-t border-[#ececec] pt-4 num text-[12.5px] font-semibold text-[#167a45]">
                {c.result}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
