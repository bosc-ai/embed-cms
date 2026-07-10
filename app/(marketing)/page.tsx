import Link from "next/link";
import CopyButton from "@/components/CopyButton";
import BusinessSwitcher from "@/components/marketing/BusinessSwitcher";
import { PLANS, PLAN_TIERS } from "@/lib/plans";

const SNIPPET = `<div id="blog"></div>
<script src="https://cms.serves.in/embed.js"
        data-site="pub_a91xk2" data-target="#blog"></script>`;

const PLATFORMS = ["WORDPRESS", "WEBFLOW", "SQUARESPACE", "WIX", "SHOPIFY", "GHOST", "ANY HTML"];

const STEPS = [
  {
    n: "01",
    title: "Connect your site",
    body: "Name your site, get a public key. Paste two lines of HTML where the blog should live — WordPress, Webflow, or plain HTML.",
  },
  {
    n: "02",
    title: "Write with your team",
    body: "Invite teammates into one shared dashboard. Draft in a distraction-free editor with tags, categories, and SEO slugs built in.",
  },
  {
    n: "03",
    title: "Hit publish",
    body: "Posts appear on the live site instantly, and the dashboard tracks status for every post in one place.",
  },
];

export default function Home() {
  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="border-b border-[#ececec] px-6 pb-[72px] pt-20 text-center sm:pt-24">
        <div className="mx-auto max-w-[820px]">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d3ead9] bg-[#f0fdf4] px-3 py-1.5 num text-[12px] text-[#167a45]">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            Live on any website in 2 minutes
          </div>
          <h1 className="mx-auto max-w-[760px] text-[40px] font-bold leading-[1.05] tracking-[-0.035em] text-[#18181b] sm:text-[52px] lg:text-[60px]">
            Publish once.
            <br />
            It&rsquo;s live on your site.
          </h1>
          <p className="mx-auto mt-6 max-w-[540px] text-[17px] leading-[1.6] text-[#52525b]">
            EmbedCMS puts a full blog on any website with two lines of HTML. Write, publish,
            invite your team, and track every post — from one dashboard.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="rounded-lg bg-brand px-[22px] py-[11px] text-[14px] font-semibold text-white transition hover:bg-[#1c8a4e]"
            >
              Start free — no card
            </Link>
            <Link
              href="/how-it-works"
              className="rounded-lg border border-[#e4e4e7] bg-white px-[22px] py-[11px] text-[14px] font-semibold text-[#3f3f46] transition hover:bg-[#f7f7f6]"
            >
              See it work
            </Link>
          </div>

          {/* The snippet, front and center */}
          <div className="mx-auto mt-14 max-w-[560px] overflow-hidden rounded-[10px] border border-[#e4e4e7] bg-white text-left">
            <div className="flex items-center justify-between border-b border-[#ececec] px-3.5 py-2.5">
              <span className="num text-[11px] text-[#a1a1aa]">the whole integration</span>
              <CopyButton
                text={SNIPPET}
                label="copy"
                className="num cursor-pointer border-0 bg-transparent p-0 text-[11px] font-semibold text-[#167a45] hover:text-[#0e5c33]"
              />
            </div>
            <pre className="m-0 overflow-x-auto p-4 num text-[12.5px] leading-[1.7] text-[#3f3f46]">
              <code>{SNIPPET}</code>
            </pre>
          </div>

          <div className="mt-11 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 num text-[12px] tracking-[0.04em] text-[#a1a1aa]">
            {PLATFORMS.map((p) => (
              <span key={p}>{p}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Business switcher */}
      <section className="border-b border-[#ececec] px-6 py-20">
        <div className="mx-auto max-w-[1000px]">
          <p className="ledger-label text-[#167a45]">One CMS, every kind of business</p>
          <div className="mt-3 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <h2 className="max-w-[480px] text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-[#18181b] sm:text-[34px]">
              Same content engine. Their brand, their site.
            </h2>
            <p className="max-w-[340px] text-[14.5px] leading-[1.6] text-[#71717a]">
              The embed inherits each site&rsquo;s theme color and fonts. Pick a business to see
              the exact same posts, restyled.
            </p>
          </div>
          <div className="mt-8">
            <BusinessSwitcher />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ 3 steps */}
      <section className="border-b border-[#ececec] px-6 py-20">
        <div className="mx-auto grid max-w-[1000px] gap-12 md:grid-cols-[300px_1fr] md:gap-16">
          <div>
            <p className="ledger-label text-[#167a45]">How it works</p>
            <h2 className="mt-3 text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-[#18181b] sm:text-[34px]">
              Three steps. Then you never touch it again.
            </h2>
          </div>
          <div>
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                className={`grid grid-cols-[56px_1fr] gap-5 py-[22px] ${
                  i < STEPS.length - 1 ? "border-b border-[#ececec]" : ""
                }`}
              >
                <span className="num text-[13px] font-semibold text-[#a1a1aa]">{s.n}</span>
                <div>
                  <p className="text-[16px] font-semibold text-[#18181b]">{s.title}</p>
                  <p className="mt-1.5 text-[14px] leading-[1.6] text-[#71717a]">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------- Dashboard feature band */}
      <section className="border-b border-[#ececec] bg-[#fafaf9] px-6 py-20">
        <div className="mx-auto max-w-[1000px]">
          <div className="mb-11 text-center">
            <p className="ledger-label text-[#167a45]">One dashboard</p>
            <h2 className="mx-auto mt-3 max-w-[560px] text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-[#18181b] sm:text-[34px]">
              Write, track, and manage the team — one page.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {/* Analytics */}
            <div className="rounded-xl border border-[#e4e4e7] bg-white p-6 transition hover:border-[#c9c9cd]">
              <div className="mb-[18px] flex h-[120px] items-end gap-1.5 rounded-lg border border-dashed border-[#d9d9d6] p-3.5">
                {[30, 55, 42, 75, 60, 90].map((h, i) => (
                  <span
                    key={i}
                    className="flex-1 rounded-[3px]"
                    style={{ height: `${h}%`, background: h >= 75 ? "#22a45d" : "#bbe8cd" }}
                  />
                ))}
              </div>
              <p className="text-[15px] font-semibold text-[#18181b]">Post analytics</p>
              <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#71717a]">
                Views, top posts, and publish status per site — without wiring up a single
                analytics tool.
              </p>
            </div>
            {/* Team */}
            <div className="rounded-xl border border-[#e4e4e7] bg-white p-6 transition hover:border-[#c9c9cd]">
              <div className="mb-[18px] grid h-[120px] content-center gap-2 rounded-lg border border-dashed border-[#d9d9d6] p-3.5">
                {[
                  { av: "#dcfce7", role: "EDITOR", c: "#167a45", bg: "#f0fdf4" },
                  { av: "#fde9d9", role: "WRITER", c: "#b45309", bg: "#fef3c7" },
                  { av: "#e0e7ff", role: "ADMIN", c: "#4338ca", bg: "#e0e7ff" },
                ].map((r) => (
                  <div key={r.role} className="flex items-center gap-2">
                    <span className="h-5 w-5 rounded-full" style={{ background: r.av }} />
                    <span className="h-[7px] flex-1 rounded bg-[#efefee]" />
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                      style={{ color: r.c, background: r.bg }}
                    >
                      {r.role}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[15px] font-semibold text-[#18181b]">Invite your team</p>
              <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#71717a]">
                Writers, editors, admins — everyone works in the same dashboard with the right
                permissions.
              </p>
            </div>
            {/* Status */}
            <div className="rounded-xl border border-[#e4e4e7] bg-white p-6 transition hover:border-[#c9c9cd]">
              <div className="mb-[18px] grid h-[120px] content-center gap-2 rounded-lg border border-dashed border-[#d9d9d6] p-3.5">
                {[
                  { w: "45%", role: "LIVE", c: "#167a45", bg: "#f0fdf4" },
                  { w: "60%", role: "LIVE", c: "#167a45", bg: "#f0fdf4" },
                  { w: "52%", role: "DRAFT", c: "#71717a", bg: "#f4f4f5" },
                ].map((r, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="h-[7px] rounded bg-[#efefee]" style={{ width: r.w }} />
                    <span
                      className="rounded px-1.5 py-0.5 text-[9px] font-bold"
                      style={{ color: r.c, background: r.bg }}
                    >
                      {r.role}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[15px] font-semibold text-[#18181b]">Status at a glance</p>
              <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#71717a]">
                Drafts, scheduled, live — see every post&rsquo;s state across all your connected
                sites.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Pricing */}
      <section className="border-b border-[#ececec] px-6 py-20">
        <div className="mx-auto max-w-[1000px]">
          <div className="mb-9 flex items-end justify-between">
            <h2 className="text-[28px] font-bold tracking-[-0.025em] text-[#18181b] sm:text-[34px]">
              Simple pricing.
            </h2>
            <span className="num text-[12px] text-[#71717a]">save 20% yearly</span>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {PLAN_TIERS.map((tier) => {
              const p = PLANS[tier];
              const hi = p.highlight;
              return (
                <div
                  key={tier}
                  className={`rounded-xl border bg-white p-[26px] ${
                    hi ? "border-brand shadow-[0_0_0_3px_#dcfce7]" : "border-[#e4e4e7]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[15px] font-bold text-[#18181b]">{p.name}</p>
                    {hi && (
                      <span className="num rounded-full border border-[#d3ead9] bg-[#f0fdf4] px-2 py-[3px] text-[10px] font-bold tracking-[0.05em] text-[#167a45]">
                        POPULAR
                      </span>
                    )}
                  </div>
                  <p className="mt-3.5 text-[34px] font-bold tracking-[-0.03em] text-[#18181b]">
                    ${p.monthlyPrice}
                    <span className="text-[13px] font-medium tracking-normal text-[#a1a1aa]">/mo</span>
                  </p>
                  <p className="mt-2 text-[13px] leading-[1.5] text-[#71717a]">{p.tagline}</p>
                  <div className="mt-[18px] grid gap-2">
                    {p.features.map((f) => (
                      <span key={f} className="flex gap-2 text-[13px] text-[#3f3f46]">
                        <span className="font-bold text-brand">✓</span>
                        {f}
                      </span>
                    ))}
                  </div>
                  <Link
                    href="/signup"
                    className={`mt-6 block rounded-lg py-2.5 text-center text-[13px] font-semibold transition ${
                      hi
                        ? "bg-brand text-white hover:bg-[#1c8a4e]"
                        : "border border-[#e4e4e7] bg-white text-[#3f3f46] hover:bg-[#f7f7f6]"
                    }`}
                  >
                    Get {p.name}
                  </Link>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-center num text-[11.5px] text-[#a1a1aa]">
            Compare every feature on the{" "}
            <Link href="/pricing" className="font-semibold text-[#167a45] hover:underline">
              pricing page →
            </Link>
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------- Footer CTA */}
      <section className="px-6 py-24 text-center">
        <h2 className="mx-auto max-w-[520px] text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[40px]">
          Your blog could be live before lunch.
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-lg bg-brand px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-[#1c8a4e]"
          >
            Create free account
          </Link>
          <Link
            href="/contact"
            className="rounded-lg border border-[#e4e4e7] bg-white px-6 py-3 text-[14px] font-semibold text-[#3f3f46] transition hover:bg-[#f7f7f6]"
          >
            Talk to us
          </Link>
        </div>
      </section>
    </>
  );
}
