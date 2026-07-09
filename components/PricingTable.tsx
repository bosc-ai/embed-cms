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
      <div className="mx-auto mb-14 flex w-fit items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900/60 p-1">
        {BILLING_CYCLES.map((c) => {
          const active = cycle === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                active ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-white"
              }`}
            >
              {CYCLE_LABEL[c]}
              {CYCLE_SAVE[c] && (
                <span
                  className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-zinc-950/15 text-zinc-900" : "bg-emerald-500/15 text-emerald-400"
                  }`}
                >
                  {CYCLE_SAVE[c]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tiers — middle (Pro) is elevated, so they're deliberately not equal cards */}
      <div className="mx-auto grid max-w-5xl items-center gap-6 lg:grid-cols-3">
        {PLAN_TIERS.map((tier) => {
          const def = PLANS[tier];
          const mo = monthlyEquivalent(tier, cycle);
          const total = cycleTotal(tier, cycle);
          const hot = def.highlight;
          return (
            <div
              key={tier}
              className={`flex flex-col rounded-2xl border p-8 transition ${
                hot
                  ? "border-emerald-500/70 bg-zinc-900/50 shadow-2xl shadow-emerald-500/10 lg:-my-4 lg:py-12"
                  : "border-zinc-800 bg-zinc-900/10 hover:border-zinc-700"
              }`}
            >
              {hot && (
                <span className="mb-4 w-fit rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-950">
                  Most popular
                </span>
              )}
              <h3 className="text-xl font-bold text-white">{def.name}</h3>
              <p className="mt-2 text-sm text-zinc-500">{def.tagline}</p>

              <div className="mt-6 flex items-baseline text-white">
                <span className="font-mono text-5xl font-extrabold tracking-tight tabular-nums">
                  ${mo}
                </span>
                <span className="ml-1 text-sm font-semibold text-zinc-500">/mo</span>
              </div>
              <p className="mt-1 h-4 text-xs text-zinc-500">
                {cycle === "monthly"
                  ? "billed monthly"
                  : `billed ${CYCLE_LABEL[cycle].toLowerCase()} · $${total}`}
              </p>

              <ul className="mt-8 space-y-3 text-sm text-zinc-300">
                {def.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <CheckIcon
                      size={16}
                      weight="bold"
                      className="mt-0.5 shrink-0 text-emerald-500"
                    />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/signup"
                className={`btn mt-8 w-full ${
                  hot
                    ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                    : "border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                }`}
              >
                Get {def.name}
              </Link>
            </div>
          );
        })}
      </div>

      <p className="mt-10 text-center text-xs text-zinc-500">
        Prices in USD. Plans are activated by our team after checkout while online payments roll out.
      </p>
    </div>
  );
}
