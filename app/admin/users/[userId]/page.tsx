import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLE_BADGE, ROLE_LABEL, isRole } from "@/lib/roles";
import {
  PLANS,
  PLAN_TIERS,
  PLAN_BADGE,
  BILLING_CYCLES,
  CYCLE_LABEL,
  isPlanTier,
  isBillingCycle,
  limitText,
} from "@/lib/plans";
import {
  adminDeleteSiteAction,
  adminDeleteUserAction,
  adminSetUserStatusAction,
  adminImpersonateAction,
  adminSetUserPlanAction,
  adminSetPasswordAction,
} from "@/lib/actions";
import ConfirmButton from "@/components/ConfirmButton";
import SubmitButton from "@/components/SubmitButton";

export default async function AdminUserPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const admin = await requireSuperAdmin();
  const { userId } = await params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      sites: {
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { posts: true } } },
      },
      ownedMemberships: {
        include: { member: { select: { email: true, name: true } } },
        orderBy: { createdAt: "asc" },
      },
      membership: true,
      supportRequests: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!user) notFound();

  const isSuper = user.role === "superadmin";
  const isSelf = user.id === admin.id;
  const suspended = user.status === "suspended";
  const protectedAccount = isSuper || isSelf;
  const tier = isPlanTier(user.plan) ? user.plan : "basic";
  const cycle = isBillingCycle(user.billingCycle) ? user.billingCycle : "monthly";

  const parentWorkspace = user.membership
    ? await prisma.user.findUnique({
        where: { id: user.membership.ownerId },
        select: { email: true },
      })
    : null;

  return (
    <div className="space-y-8">
      <Link href="/admin" className="text-sm font-medium text-zinc-500 hover:text-brand">
        &larr; Back to overview
      </Link>

      {/* Header + controls */}
      <div className="card card-pad flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-zinc-800">
              {user.name || user.email}
            </h1>
            <span className={`badge ${isSuper ? "badge-sky" : "badge-zinc"}`}>
              {isSuper ? "admin" : "user"}
            </span>
            <span className={`badge ${suspended ? "badge-red" : "badge-green"}`}>
              {suspended ? "Suspended" : "Active"}
            </span>
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            {user.email} · joined {user.createdAt.toLocaleDateString()}
          </p>
        </div>

        {!protectedAccount ? (
          <div className="flex flex-wrap items-center gap-2">
            <form action={adminImpersonateAction}>
              <input type="hidden" name="userId" value={user.id} />
              <SubmitButton pendingText="Entering…" className="btn btn-primary btn-sm">
                Enter account
              </SubmitButton>
            </form>
            <form action={adminSetUserStatusAction}>
              <input type="hidden" name="userId" value={user.id} />
              <input type="hidden" name="status" value={suspended ? "active" : "suspended"} />
              <SubmitButton pendingText="…" className="btn btn-secondary btn-sm">
                {suspended ? "Reactivate" : "Suspend"}
              </SubmitButton>
            </form>
            <form action={adminDeleteUserAction}>
              <input type="hidden" name="userId" value={user.id} />
              <ConfirmButton
                message={`Delete ${user.email} and ALL their sites & posts? This cannot be undone.`}
                className="btn btn-ghost btn-sm text-red-600"
              >
                Delete
              </ConfirmButton>
            </form>
          </div>
        ) : (
          <span className="text-xs text-zinc-400">
            {isSelf ? "This is your account" : "Super-admin account (protected)"}
          </span>
        )}
      </div>

      {parentWorkspace && (
        <p className="rounded-xl border border-[var(--border)] bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
          Member of{" "}
          <Link
            href={`/admin/users/${user.membership!.ownerId}`}
            className="font-medium text-brand"
          >
            {parentWorkspace.email}
          </Link>
          &apos;s workspace as{" "}
          {ROLE_LABEL[isRole(user.membership!.role) ? user.membership!.role : "developer"]}.
        </p>
      )}

      {/* Subscription */}
      {!isSuper && (
        <section className="card card-pad">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-zinc-800">Subscription</h2>
              <p className="mt-0.5 text-sm text-zinc-500">
                Assign this account&apos;s plan and billing cycle.
              </p>
            </div>
            <span className={`badge ${PLAN_BADGE[tier]}`}>
              {PLANS[tier].name} · {CYCLE_LABEL[cycle]}
            </span>
          </div>

          <form
            action={adminSetUserPlanAction}
            className="mt-4 grid gap-4 sm:grid-cols-3"
          >
            <input type="hidden" name="userId" value={user.id} />
            <label className="block">
              <span className="label">Plan</span>
              <select name="plan" defaultValue={tier} className="select">
                {PLAN_TIERS.map((t) => (
                  <option key={t} value={t}>
                    {PLANS[t].name} — ${PLANS[t].monthlyPrice}/mo
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Billing cycle</span>
              <select name="billingCycle" defaultValue={cycle} className="select">
                {BILLING_CYCLES.map((c) => (
                  <option key={c} value={c}>
                    {CYCLE_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">
                Renews / expires <span className="hint">(optional)</span>
              </span>
              <input
                type="date"
                name="planExpiresAt"
                defaultValue={
                  user.planExpiresAt
                    ? user.planExpiresAt.toISOString().slice(0, 10)
                    : ""
                }
                className="input"
              />
            </label>
            <div className="sm:col-span-3">
              <SubmitButton pendingText="Saving…">Save subscription</SubmitButton>
            </div>
          </form>

          <div className="mt-4 grid gap-2 border-t border-zinc-100 pt-4 text-sm text-zinc-600 sm:grid-cols-3">
            <span>
              Sites: <strong className="text-zinc-900">{limitText(PLANS[tier].limits.sites)}</strong>
            </span>
            <span>
              Posts / site:{" "}
              <strong className="text-zinc-900">{limitText(PLANS[tier].limits.postsPerSite)}</strong>
            </span>
            <span>
              Team members:{" "}
              <strong className="text-zinc-900">{limitText(PLANS[tier].limits.teamMembers)}</strong>
            </span>
          </div>
        </section>
      )}

      {/* Login */}
      {!protectedAccount && (
        <section className="card card-pad">
          <h2 className="font-semibold text-zinc-800">Login</h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            Set a new password for this account — useful for a client who signed up with
            Google only, or who needs a reset without email delivery.
          </p>
          <form action={adminSetPasswordAction} className="mt-4 flex flex-wrap items-end gap-3">
            <input type="hidden" name="userId" value={user.id} />
            <label className="block">
              <span className="label">New password</span>
              <input
                type="password"
                name="newPassword"
                placeholder="At least 8 characters"
                minLength={8}
                required
                autoComplete="new-password"
                className="input"
              />
            </label>
            <SubmitButton pendingText="Saving…">Set password</SubmitButton>
          </form>
        </section>
      )}

      {/* Sites */}
      <section>
        <h2 className="mb-3 font-semibold">Sites ({user.sites.length})</h2>
        {user.sites.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-zinc-500">
            No sites.
          </p>
        ) : (
          <div className="card divide-y divide-[var(--border)]">
            {user.sites.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 p-4">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: s.themeColor }}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-800">{s.name}</p>
                    <p className="truncate text-xs text-zinc-400">
                      {s._count.posts} posts ·{" "}
                      <code className="rounded bg-zinc-100 px-1 py-0.5">{s.publicKey}</code>
                    </p>
                  </div>
                </div>
                <form action={adminDeleteSiteAction}>
                  <input type="hidden" name="siteId" value={s.id} />
                  <input type="hidden" name="userId" value={user.id} />
                  <ConfirmButton
                    message={`Delete site "${s.name}" and all its posts?`}
                    className="btn btn-ghost btn-sm text-red-600"
                  >
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Their team */}
      {user.ownedMemberships.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Team ({user.ownedMemberships.length})</h2>
          <div className="card divide-y divide-[var(--border)]">
            {user.ownedMemberships.map((m) => {
              const role = isRole(m.role) ? m.role : "developer";
              return (
                <div key={m.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-800">
                      {m.member.name || m.member.email}
                    </p>
                    <p className="truncate text-xs text-zinc-400">{m.member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.status === "suspended" && (
                      <span className="badge badge-red">Suspended</span>
                    )}
                    <span className={`badge ${ROLE_BADGE[role]}`}>{ROLE_LABEL[role]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Support history */}
      {user.supportRequests.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">
            Support requests ({user.supportRequests.length})
          </h2>
          <div className="card divide-y divide-[var(--border)]">
            {user.supportRequests.map((r) => (
              <Link
                key={r.id}
                href="/admin/support"
                className="flex items-center justify-between gap-3 p-4 hover:bg-zinc-50"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-zinc-800">
                    {r.subject}
                  </span>
                  <span className="block text-xs text-zinc-400">
                    {r.createdAt.toLocaleDateString()}
                  </span>
                </span>
                <span
                  className={`badge ${
                    r.status === "resolved"
                      ? "badge-green"
                      : r.status === "in_progress"
                      ? "badge-sky"
                      : "badge-amber"
                  }`}
                >
                  {r.status}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
