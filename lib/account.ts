import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { getCurrentUser } from "./auth";
import { can, isRole, type Capability, type Role } from "./roles";
import {
  isBillingCycle,
  isPlanTier,
  type BillingCycle,
  type PlanTier,
} from "./plans";

/**
 * The acting user resolved to a workspace + role.
 *
 * A user owns their own workspace by default (role "owner", ownerId = own id).
 * If they hold an ACTIVE membership in someone else's workspace, that takes
 * precedence: they act inside the owner's workspace with the membership role.
 * (v1: a user belongs to at most one other workspace — enforced by the unique
 * Membership.userId.)
 */
export type Account = {
  user: { id: string; email: string; name: string | null; role: string };
  ownerId: string; // the workspace owner whose sites/posts are in scope
  role: Role; // this user's role within that workspace
  isMember: boolean; // true when acting inside someone else's workspace
  plan: PlanTier; // the workspace owner's subscription tier
  billingCycle: BillingCycle;
  // Platform owner (super admin). Everything is unlimited for them and every
  // current/future gated feature should treat this as an unconditional pass —
  // check `account.isPlatformAdmin` FIRST in any plan/feature gate you add.
  isPlatformAdmin: boolean;
};

function normPlan(tier: string): PlanTier {
  return isPlanTier(tier) ? tier : "basic";
}
function normCycle(cycle: string): BillingCycle {
  return isBillingCycle(cycle) ? cycle : "monthly";
}

export const getAccount = cache(async (): Promise<Account | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  // The super admin gets the top (unlimited) tier no matter what's stored, so
  // nothing is ever gated from the platform owner — now or for future features.
  const isPlatformAdmin = user.role === "superadmin";

  const membership = await prisma.membership.findUnique({
    where: { userId: user.id },
    select: {
      ownerId: true,
      role: true,
      status: true,
      owner: { select: { plan: true, billingCycle: true } },
    },
  });

  const base = {
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    isPlatformAdmin,
  };

  if (membership && membership.status === "active") {
    return {
      ...base,
      ownerId: membership.ownerId,
      role: isRole(membership.role) ? membership.role : "developer",
      isMember: true,
      plan: isPlatformAdmin ? "scale" : normPlan(membership.owner.plan),
      billingCycle: normCycle(membership.owner.billingCycle),
    };
  }

  return {
    ...base,
    ownerId: user.id,
    role: "owner",
    isMember: false,
    plan: isPlatformAdmin ? "scale" : normPlan(user.plan),
    billingCycle: normCycle(user.billingCycle),
  };
});

/** Require an authenticated account; redirect to /login otherwise. */
export async function requireAccount(): Promise<Account> {
  const account = await getAccount();
  if (!account) redirect("/login");
  return account;
}

/** Require a capability; redirect to the dashboard if the role lacks it. */
export async function requireCapability(capability: Capability): Promise<Account> {
  const account = await requireAccount();
  if (!can(account.role, capability)) redirect("/dashboard");
  return account;
}

/** Boolean check without redirecting. */
export function accountCan(account: Account, capability: Capability): boolean {
  return can(account.role, capability);
}
