import Link from "next/link";
import { CrownIcon, ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import {
  PLANS,
  CYCLE_LABEL,
  limitText,
  type PlanTier,
  type BillingCycle,
} from "@/lib/plans";

export default function PlanSummary({
  plan,
  cycle,
  sitesUsed,
  postsUsed,
  teamUsed,
  isMember,
  isPlatformAdmin,
}: {
  plan: PlanTier;
  cycle: BillingCycle;
  sitesUsed: number;
  postsUsed: number;
  teamUsed: number;
  isMember: boolean;
  isPlatformAdmin: boolean;
}) {
  // The platform owner has no plan limits — show an unlimited state.
  if (isPlatformAdmin) {
    return (
      <section className="card card-pad flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white">
            <CrownIcon size={18} weight="fill" />
          </span>
          <div>
            <p className="text-sm font-semibold text-zinc-800">Platform admin</p>
            <p className="text-xs text-zinc-400">Unlimited access to every feature</p>
          </div>
        </div>
        <span className="badge plan-admin">Unlimited</span>
      </section>
    );
  }

  const def = PLANS[plan];
  const metrics = [
    { label: "Sites", used: sitesUsed, limit: def.limits.sites },
    { label: "Posts", used: postsUsed, limit: def.limits.postsPerSite },
    { label: "Team", used: teamUsed, limit: def.limits.teamMembers },
  ];

  return (
    <section className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand/10 text-brand">
            <CrownIcon size={18} weight="fill" />
          </span>
          <div>
            <p className="text-sm font-semibold text-zinc-800">{def.name} plan</p>
            <p className="text-xs text-zinc-400">{CYCLE_LABEL[cycle]} billing</p>
          </div>
        </div>
        {!isMember && (
          <Link href="/pricing" className="btn btn-secondary btn-sm">
            {plan === "scale" ? "View plans" : "Upgrade"}
            <ArrowRightIcon size={14} />
          </Link>
        )}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {metrics.map((m) => {
          const unlimited = m.limit === null;
          const pct = unlimited
            ? 100
            : Math.min(100, Math.round((m.used / Math.max(1, m.limit!)) * 100));
          const nearLimit = !unlimited && pct >= 80;
          return (
            <div key={m.label}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-zinc-500">{m.label}</span>
                <span className="font-mono tabular-nums text-zinc-800">
                  {m.used}
                  <span className="text-zinc-400"> / {limitText(m.limit)}</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    nearLimit ? "bg-amber-500" : "bg-brand"
                  }`}
                  style={{ width: `${pct}%`, opacity: unlimited ? 0.2 : 1 }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
