"use client";

import { useState, useTransition } from "react";
import { adminSetUserPlanValues } from "@/lib/actions";
import {
  PLANS,
  PLAN_TIERS,
  BILLING_CYCLES,
  CYCLE_LABEL,
  limitText,
  isPlanTier,
  isBillingCycle,
  type PlanTier,
  type BillingCycle,
} from "@/lib/plans";

export default function AdminPlanControl({
  userId,
  plan,
  billingCycle,
}: {
  userId: string;
  plan: string;
  billingCycle: string;
}) {
  const [tier, setTier] = useState<PlanTier>(isPlanTier(plan) ? plan : "basic");
  const [cycle, setCycle] = useState<BillingCycle>(
    isBillingCycle(billingCycle) ? billingCycle : "monthly"
  );
  const [isPending, startTransition] = useTransition();

  // Update local state immediately (controlled selects + live limits) and
  // persist in the background. No <form>, so nothing resets our state.
  function save(nextTier: PlanTier, nextCycle: BillingCycle) {
    setTier(nextTier);
    setCycle(nextCycle);
    startTransition(() => adminSetUserPlanValues(userId, nextTier, nextCycle));
  }

  const limits = PLANS[tier].limits;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <select
          value={tier}
          onChange={(e) => save(e.target.value as PlanTier, cycle)}
          className="select w-auto py-1 pr-7 text-xs font-medium"
          aria-label="Plan tier"
        >
          {PLAN_TIERS.map((t) => (
            <option key={t} value={t}>
              {PLANS[t].name}
            </option>
          ))}
        </select>
        <select
          value={cycle}
          onChange={(e) => save(tier, e.target.value as BillingCycle)}
          className="select w-auto py-1 pr-7 text-xs"
          aria-label="Billing cycle"
        >
          {BILLING_CYCLES.map((c) => (
            <option key={c} value={c}>
              {CYCLE_LABEL[c]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2 text-[10px] leading-tight text-zinc-400">
        <span>
          {limitText(limits.sites)} sites · {limitText(limits.postsPerSite)} posts ·{" "}
          {limitText(limits.teamMembers)} team
        </span>
        {isPending && (
          <span className="inline-flex items-center gap-1 text-zinc-400">
            <span className="spinner" /> Saving
          </span>
        )}
      </div>
    </div>
  );
}
