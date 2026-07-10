"use client";

import { useState } from "react";

type Post = { tag: string; title: string; meta: string };
type Business = {
  name: string;
  brand: string;
  domain: string;
  accent: string;
  tint: string;
  sectionTitle: string;
  posts: Post[];
};

const BUSINESSES: Business[] = [
  {
    name: "Bakery",
    brand: "Bloom & Flour",
    domain: "bloomandflour.com/journal",
    accent: "#b4552c",
    tint: "#f8e8dd",
    sectionTitle: "From the oven",
    posts: [
      { tag: "Recipes", title: "Sourdough, slowly: our 48-hour loaf", meta: "Mar 4 · 5 min read" },
      { tag: "News", title: "The fall menu is here", meta: "Feb 27 · 3 min read" },
      { tag: "Behind the counter", title: "Meet our head baker, Rosa", meta: "Feb 18 · 4 min read" },
    ],
  },
  {
    name: "Law firm",
    brand: "Harper & Lowe LLP",
    domain: "harperlowe.law/insights",
    accent: "#1e3a5f",
    tint: "#e3eaf2",
    sectionTitle: "Insights",
    posts: [
      { tag: "Employment", title: "2026 employment law changes to watch", meta: "Mar 2 · 7 min read" },
      { tag: "Contracts", title: "NDAs, explained in plain English", meta: "Feb 24 · 6 min read" },
      { tag: "Firm news", title: "Harper & Lowe opens Austin office", meta: "Feb 12 · 2 min read" },
    ],
  },
  {
    name: "SaaS startup",
    brand: "Driftly",
    domain: "driftly.io/blog",
    accent: "#5b5bd6",
    tint: "#e9e9fb",
    sectionTitle: "The Driftly blog",
    posts: [
      { tag: "Changelog", title: "v2.4: workspaces, faster sync", meta: "Mar 5 · 2 min read" },
      { tag: "Growth", title: "How we cut churn 30% in a quarter", meta: "Feb 26 · 8 min read" },
      { tag: "Engineering", title: "Rebuilding our editor from scratch", meta: "Feb 15 · 10 min read" },
    ],
  },
  {
    name: "Real estate",
    brand: "Northgate Realty",
    domain: "northgaterealty.com/guides",
    accent: "#0f766e",
    tint: "#dcefed",
    sectionTitle: "Buyer's guides",
    posts: [
      { tag: "Market", title: "Q3 market report: what buyers should know", meta: "Mar 1 · 6 min read" },
      { tag: "Selling", title: "Staging that actually sells", meta: "Feb 21 · 5 min read" },
      { tag: "Neighborhoods", title: "Guide to the Riverside district", meta: "Feb 9 · 7 min read" },
    ],
  },
];

export default function BusinessSwitcher() {
  const [active, setActive] = useState(0);
  const biz = BUSINESSES[active];

  return (
    <div>
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {BUSINESSES.map((b, i) => {
          const on = i === active;
          return (
            <button
              key={b.name}
              type="button"
              onClick={() => setActive(i)}
              className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition ${
                on
                  ? "border-[#18181b] bg-[#18181b] text-white"
                  : "border-[#e4e4e7] bg-white text-[#52525b] hover:border-[#a1a1aa]"
              }`}
            >
              {b.name}
            </button>
          );
        })}
      </div>

      {/* Browser preview */}
      <div className="mt-5 overflow-hidden rounded-xl border border-[#e4e4e7] bg-white">
        <div className="flex items-center gap-2 border-b border-[#ececec] bg-[#fafafa] px-3.5 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
          <span className="ml-2.5 num text-[11.5px] text-[#a1a1aa]">{biz.domain}</span>
        </div>

        {/* Fake site header */}
        <div className="flex items-center justify-between border-b border-[#f0f0ef] px-7 py-3.5">
          <span className="text-[15px] font-bold tracking-tight" style={{ color: biz.accent }}>
            {biz.brand}
          </span>
          <span className="hidden text-[12px] font-medium text-[#a1a1aa] sm:inline">
            Home · Blog · About
          </span>
        </div>

        {/* Rendered blog */}
        <div className="px-7 py-6 sm:px-7">
          <div className="mb-4.5 flex items-center justify-between">
            <span className="text-[19px] font-bold tracking-tight text-[#27272a]">
              {biz.sectionTitle}
            </span>
            <span className="num hidden text-[10.5px] text-[#c4c4c8] sm:inline">
              rendered by embed.js
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {biz.posts.map((p) => (
              <div
                key={p.title}
                className="overflow-hidden rounded-[10px] border border-[#ececec] transition hover:border-[#d4d4d8]"
              >
                <div
                  className="flex h-[92px] items-center justify-center"
                  style={{ background: biz.tint }}
                >
                  <span
                    className="num text-[10px] opacity-70"
                    style={{ color: biz.accent }}
                  >
                    cover image
                  </span>
                </div>
                <div className="px-4 pb-4 pt-3.5">
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.05em]"
                    style={{ color: biz.accent }}
                  >
                    {p.tag}
                  </span>
                  <p className="mt-1.5 text-[14px] font-semibold leading-[1.35] text-[#27272a]">
                    {p.title}
                  </p>
                  <p className="mt-2 text-[11.5px] text-[#a1a1aa]">{p.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
