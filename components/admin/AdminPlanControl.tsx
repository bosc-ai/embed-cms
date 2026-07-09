"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { adminSetUserPlanAction } from "@/lib/actions";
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

function SavingHint() {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400">
      <span className="spinner" /> Saving
    </span>
  );
}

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
  const formRef = useRef<HTMLFormElement>(null);
  const limits = PLANS[tier].limits;

  return (
    <form ref={formRef} action={adminSetUserPlanAction} className="space-y-1.5">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex items-center gap-1.5">
        <select
          name="plan"
          value={tier}
          onChange={(e) => {
            setTier(e.target.value as PlanTier);
            formRef.current?.requestSubmit();
          }}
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
          name="billingCycle"
          value={cycle}
          onChange={(e) => {
            setCycle(e.target.value as BillingCycle);
            formRef.current?.requestSubmit();
          }}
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
        <SavingHint />
      </div>
    </form>
  );
}
