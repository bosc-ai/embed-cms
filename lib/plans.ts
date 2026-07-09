// Subscription catalogue. Prices/limits/features are intentionally easy to edit
// here in one place — the admin panel, client dashboard, and pricing page all
// read from this file. Billing is assigned by the super admin for now; a
// payment provider can be wired in later without changing these shapes.

/* ------------------------------- Billing cycles --------------------------- */

export const BILLING_CYCLES = ["monthly", "quarterly", "yearly"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const CYCLE_LABEL: Record<BillingCycle, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

export const CYCLE_MONTHS: Record<BillingCycle, number> = {
  monthly: 1,
  quarterly: 3,
  yearly: 12,
};

// Discount applied for committing to a longer cycle.
export const CYCLE_DISCOUNT: Record<BillingCycle, number> = {
  monthly: 0,
  quarterly: 0.1,
  yearly: 0.2,
};

// Short "save X%" note for the pricing toggle.
export const CYCLE_SAVE: Record<BillingCycle, string> = {
  monthly: "",
  quarterly: "Save 10%",
  yearly: "Save 20%",
};

/* ---------------------------------- Tiers --------------------------------- */

export const PLAN_TIERS = ["basic", "pro", "scale"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export type PlanLimits = {
  sites: number | null; // null = unlimited
  postsPerSite: number | null;
  teamMembers: number | null; // members beyond the owner
};

export type PlanDef = {
  tier: PlanTier;
  name: string;
  tagline: string;
  monthlyPrice: number; // USD, base per month
  limits: PlanLimits;
  features: string[];
  highlight?: boolean; // "recommended" tier
};

export const PLANS: Record<PlanTier, PlanDef> = {
  basic: {
    tier: "basic",
    name: "Basic",
    tagline: "Publish to one site and get going.",
    monthlyPrice: 12,
    // Solo creator: one site, a modest post cap, no teammates.
    limits: { sites: 1, postsPerSite: 20, teamMembers: 0 },
    features: [
      "1 connected site",
      "Up to 20 posts per site",
      "JavaScript widget embedding",
      "RSS feed & sitemap",
      "Community support",
    ],
  },
  pro: {
    tier: "pro",
    name: "Pro",
    tagline: "For teams running content across sites.",
    monthlyPrice: 29,
    highlight: true,
    // Small team: several sites, unlimited posts, a handful of collaborators.
    limits: { sites: 5, postsPerSite: null, teamMembers: 5 },
    features: [
      "5 connected sites",
      "Unlimited posts",
      "Custom domain & reverse proxy",
      "Headless REST API & webhooks",
      "Up to 5 team members",
      "Remove EmbedCMS branding",
      "Email support",
    ],
  },
  scale: {
    tier: "scale",
    name: "Scale",
    tagline: "Unlimited everything for agencies.",
    monthlyPrice: 79,
    // Agency: no ceilings anywhere.
    limits: { sites: null, postsPerSite: null, teamMembers: null },
    features: [
      "Unlimited sites",
      "Unlimited posts",
      "Unlimited team members",
      "Everything in Pro",
      "Static site export",
      "Priority support",
    ],
  },
};

/* --------------------------------- Helpers -------------------------------- */

export function isPlanTier(v: string): v is PlanTier {
  return (PLAN_TIERS as readonly string[]).includes(v);
}
export function isBillingCycle(v: string): v is BillingCycle {
  return (BILLING_CYCLES as readonly string[]).includes(v);
}

/** Effective monthly price for a tier on a given cycle (after discount). */
export function monthlyEquivalent(tier: PlanTier, cycle: BillingCycle): number {
  return Math.round(PLANS[tier].monthlyPrice * (1 - CYCLE_DISCOUNT[cycle]));
}

/** Total charged up front for one cycle period. */
export function cycleTotal(tier: PlanTier, cycle: BillingCycle): number {
  return monthlyEquivalent(tier, cycle) * CYCLE_MONTHS[cycle];
}

/** e.g. "Pro · Yearly" */
export function planTag(tier: PlanTier, cycle: BillingCycle): string {
  return `${PLANS[tier].name} · ${CYCLE_LABEL[cycle]}`;
}

export function limitText(n: number | null): string {
  return n === null ? "Unlimited" : String(n);
}

// Distinct badge color per tier: neutral slate → green → gold, an escalating
// ramp. (Dedicated .plan-* classes are defined in globals.css.)
export const PLAN_BADGE: Record<PlanTier, string> = {
  basic: "plan-basic",
  pro: "plan-pro",
  scale: "plan-scale",
};

// Badge for the super-admin's own "unlimited" state.
export const PLAN_BADGE_ADMIN = "plan-admin";
