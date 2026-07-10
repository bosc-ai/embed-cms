"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr";
import {
  PLANS,
  PLAN_TIERS,
  BILLING_CYCLES,
  CYCLE_LABEL,
  CYCLE_SAVE,
  monthlyEquivalent,
  cycleTotal,
  type BillingCycle,
} from "@/lib/plans";

export default function PricingTable() {
  const [cycle, setCycle] = useState<BillingCycle>("yearly");

  return (
    <div>
      {/* Billing cycle toggle */}
      <div className="mx-auto mb-12 flex w-fit items-center gap-1 rounded-full border border-[#e4e4e7] bg-white p-1">
        {BILLING_CYCLES.map((c) => {
          const active = cycle === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={`relative rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                active ? "bg-brand text-white" : "text-[#71717a] hover:text-[#18181b]"
              }`}
            >
              {CYCLE_LABEL[c]}
              {CYCLE_SAVE[c] && (
                <span
                  className={`num ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-[#f0fdf4] text-[#167a45]"
                  }`}
                >
                  {CYCLE_SAVE[c]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tiers — Pro is elevated, deliberately not equal cards */}
      <div className="mx-auto grid max-w-5xl items-center gap-5 lg:grid-cols-3">
        {PLAN_TIERS.map((tier) => {
          const def = PLANS[tier];
          const mo = monthlyEquivalent(tier, cycle);
          const total = cycleTotal(tier, cycle);
          const hot = def.highlight;
          return (
            <div
              key={tier}
              className={`flex flex-col rounded-2xl border bg-white p-7 transition ${
                hot
                  ? "border-brand shadow-[0_0_0_3px_#dcfce7] lg:-my-4 lg:py-11"
                  : "border-[#e4e4e7] hover:border-[#c9c9cd]"
              }`}
            >
              {hot && (
                <span className="num mb-4 w-fit rounded-full bg-brand px-3 py-1 text-[10px] font-bold uppercase tracking-[0.05em] text-white">
                  Most popular
                </span>
              )}
              <h3 className="text-[18px] font-bold text-[#18181b]">{def.name}</h3>
              <p className="mt-2 text-[13px] text-[#71717a]">{def.tagline}</p>

              <div className="mt-6 flex items-baseline text-[#18181b]">
                <span className="num text-[44px] font-bold tracking-[-0.03em]">${mo}</span>
                <span className="ml-1 text-[13px] font-medium text-[#a1a1aa]">/mo</span>
              </div>
              <p className="mt-1 num h-4 text-[11px] text-[#a1a1aa]">
                {cycle === "monthly"
                  ? "billed monthly"
                  : `billed ${CYCLE_LABEL[cycle].toLowerCase()} · $${total}`}
              </p>

              <ul className="mt-7 space-y-2.5 text-[13.5px] text-[#3f3f46]">
                {def.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <CheckIcon size={15} weight="bold" className="mt-0.5 shrink-0 text-brand" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/signup"
                className={`mt-7 block rounded-lg py-2.5 text-center text-[13.5px] font-semibold transition ${
                  hot
                    ? "bg-brand text-white hover:bg-[#1c8a4e]"
                    : "border border-[#e4e4e7] bg-white text-[#3f3f46] hover:bg-[#f7f7f6]"
                }`}
              >
                Get {def.name}
              </Link>
            </div>
          );
        })}
      </div>

      <p className="mt-10 text-center num text-[11.5px] text-[#a1a1aa]">
        Prices in USD. Plans are activated by our team after checkout while online payments roll out.
      </p>
    </div>
  );
}
