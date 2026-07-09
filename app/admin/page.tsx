import type { CSSProperties } from "react";
import Link from "next/link";
import {
  PLANS,
  PLAN_BADGE,
  CYCLE_LABEL,
  isPlanTier,
  isBillingCycle,
} from "@/lib/plans";
import { requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  adminDeleteUserAction,
  adminSetUserStatusAction,
  adminImpersonateAction,
} from "@/lib/actions";
import ConfirmButton from "@/components/ConfirmButton";
import SubmitButton from "@/components/SubmitButton";

function Stat({
  label,
  value,
  href,
  accent,
  i = 0,
}: {
  label: string;
  value: number;
  href?: string;
  accent?: boolean;
  i?: number;
}) {
  const body = (
    <div
      className="reveal card card-pad transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.18)]"
      style={{ "--i": i } as CSSProperties}
    >
      <p
        className={`font-mono text-3xl font-bold tracking-tight tabular-nums ${
          accent && value > 0 ? "text-amber-600" : "text-zinc-900"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-sm text-zinc-500">{label}</p>
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

export default async function AdminPage() {
  const admin = await requireSuperAdmin();

  const [
    userCount,
    siteCount,
    postCount,
    publishedCount,
    suspendedCount,
    openTickets,
    users,
    sites,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.site.count(),
    prisma.post.count(),
    prisma.post.count({ where: { status: "published" } }),
    prisma.user.count({ where: { status: "suspended" } }),
    prisma.supportRequest.count({ where: { status: { not: "resolved" } } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { sites: true } } },
    }),
    prisma.site.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true } },
        _count: { select: { posts: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform overview</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Everything across every account on EmbedCMS.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Stat label="Users" value={userCount} i={0} />
        <Stat label="Sites" value={siteCount} i={1} />
        <Stat label="Posts" value={postCount} i={2} />
        <Stat label="Published" value={publishedCount} i={3} />
        <Stat label="Suspended" value={suspendedCount} accent i={4} />
        <Stat label="Open tickets" value={openTickets} href="/admin/support" accent i={5} />
      </div>

      {/* Users */}
      <section>
        <h2 className="mb-3 font-semibold">Users</h2>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[840px] text-sm">
            <thead className="border-b border-[var(--border)] bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Sites</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {users.map((u) => {
                const isSelf = u.id === admin.id;
                const isSuper = u.role === "superadmin";
                const suspended = u.status === "suspended";
                const tier = isPlanTier(u.plan) ? u.plan : "basic";
                const cycle = isBillingCycle(u.billingCycle)
                  ? u.billingCycle
                  : "monthly";
                return (
                  <tr key={u.id} className={suspended ? "bg-red-50/40" : ""}>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="font-medium text-zinc-800 hover:text-brand"
                      >
                        {u.email}
                      </Link>
                      {u.name && (
                        <span className="block text-xs text-zinc-400">{u.name}</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`badge ${isSuper ? "badge-sky" : "badge-zinc"}`}>
                        {isSuper ? "admin" : "user"}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {isSuper ? (
                        <span className="text-zinc-300">—</span>
                      ) : (
                        <>
                          <span className={`badge ${PLAN_BADGE[tier]}`}>
                            {PLANS[tier].name}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-zinc-400">
                            {CYCLE_LABEL[cycle]}
                          </span>
                        </>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`badge ${suspended ? "badge-red" : "badge-green"}`}>
                        {suspended ? "Suspended" : "Active"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-zinc-500">{u._count.sites}</td>
                    <td className="px-5 py-3 text-zinc-500">
                      {u.createdAt.toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {!isSuper && !isSelf && (
                          <>
                            <form action={adminImpersonateAction}>
                              <input type="hidden" name="userId" value={u.id} />
                              <SubmitButton
                                pendingText="…"
                                className="btn btn-secondary btn-sm"
                              >
                                Enter
                              </SubmitButton>
                            </form>
                            <form action={adminSetUserStatusAction}>
                              <input type="hidden" name="userId" value={u.id} />
                              <input
                                type="hidden"
                                name="status"
                                value={suspended ? "active" : "suspended"}
                              />
                              <SubmitButton
                                pendingText="…"
                                className="btn btn-ghost btn-sm text-zinc-600"
                              >
                                {suspended ? "Reactivate" : "Suspend"}
                              </SubmitButton>
                            </form>
                            <form action={adminDeleteUserAction}>
                              <input type="hidden" name="userId" value={u.id} />
                              <ConfirmButton
                                message={`Delete ${u.email} and ALL their sites & posts? This cannot be undone.`}
                                className="btn btn-ghost btn-sm text-red-600"
                              >
                                Delete
                              </ConfirmButton>
                            </form>
                          </>
                        )}
                        {(isSuper || isSelf) && (
                          <span className="text-xs text-zinc-400">
                            {isSelf ? "You" : "Protected"}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sites */}
      <section>
        <h2 className="mb-3 font-semibold">Sites</h2>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-[var(--border)] bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3 font-medium">Site</th>
                <th className="px-5 py-3 font-medium">Owner</th>
                <th className="px-5 py-3 font-medium">Domain</th>
                <th className="px-5 py-3 font-medium">Posts</th>
                <th className="px-5 py-3 font-medium">Key</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {sites.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ background: s.themeColor }}
                      />
                      <span className="font-medium">{s.name}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-500">{s.user.email}</td>
                  <td className="px-5 py-3 text-zinc-500">{s.domain ?? "—"}</td>
                  <td className="px-5 py-3 text-zinc-500">{s._count.posts}</td>
                  <td className="px-5 py-3">
                    <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-700">
                      {s.publicKey}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
