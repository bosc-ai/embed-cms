import type { CSSProperties } from "react";
import { requireCapability, accountCan } from "@/lib/account";
import { prisma } from "@/lib/db";
import { originFromHeaders } from "@/lib/reqUrl";
import {
  ASSIGNABLE_ROLES,
  ROLE_BADGE,
  ROLE_LABEL,
  isRole,
} from "@/lib/roles";
import {
  changeMemberRoleAction,
  removeMemberAction,
  revokeInviteAction,
  setMemberStatusAction,
  leaveWorkspaceAction,
} from "@/lib/actions";
import InviteForm from "@/components/team/InviteForm";
import CopyButton from "@/components/CopyButton";
import ConfirmButton from "@/components/ConfirmButton";
import SubmitButton from "@/components/SubmitButton";

function Avatar({ name, email }: { name: string | null; email: string }) {
  const seed = (name || email).trim();
  const initials =
    seed
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || email[0]?.toUpperCase();
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/10 text-sm font-semibold text-brand">
      {initials}
    </span>
  );
}

export default async function TeamPage() {
  // Managers have no team access; view_team covers owner/admin/developer.
  const account = await requireCapability("view_team");
  const canManage = accountCan(account, "manage_team");
  const origin = await originFromHeaders();

  const [owner, memberships, invites] = await Promise.all([
    prisma.user.findUnique({
      where: { id: account.ownerId },
      select: { email: true, name: true },
    }),
    prisma.membership.findMany({
      where: { ownerId: account.ownerId },
      orderBy: { createdAt: "asc" },
      include: { member: { select: { id: true, email: true, name: true } } },
    }),
    prisma.invitation.findMany({
      where: { ownerId: account.ownerId, status: "pending" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const seatCount = 1 + memberships.length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-800">Team</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {canManage
            ? "Invite people to your workspace and control what each of them can do."
            : "The people who share this workspace with you."}{" "}
          <span className="text-zinc-400">
            · {seatCount} {seatCount === 1 ? "member" : "members"}
          </span>
        </p>
      </div>

      {/* Invite (owner/admin only) */}
      {canManage && (
        <section className="card card-pad space-y-4">
          <div>
            <h2 className="font-semibold">Invite a teammate</h2>
            <p className="mt-0.5 text-sm text-zinc-500">
              They&apos;ll join this workspace with the role you pick. You can change it anytime.
            </p>
          </div>
          <InviteForm />
        </section>
      )}

      {/* Pending invitations */}
      {canManage && invites.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
            Pending invitations
          </h2>
          <div className="card divide-y divide-[var(--border)]">
            {invites.map((inv, i) => {
              const link = `${origin}/invite/${inv.token}`;
              const role = isRole(inv.role) ? inv.role : "developer";
              return (
                <div
                  key={inv.id}
                  className="reveal flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  style={{ "--i": i } as CSSProperties}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-800">{inv.email}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Invited as {ROLE_LABEL[role]} · expires{" "}
                      {inv.expiresAt.toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyButton
                      text={link}
                      label="Copy invite link"
                      className="btn btn-secondary btn-sm"
                    />
                    <form action={revokeInviteAction}>
                      <input type="hidden" name="inviteId" value={inv.id} />
                      <ConfirmButton
                        message={`Revoke the invitation for ${inv.email}?`}
                        pendingText="Revoking…"
                        className="btn btn-ghost btn-sm text-red-600"
                      >
                        Revoke
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Members */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">
          Members
        </h2>
        <div className="card divide-y divide-[var(--border)]">
          {/* Owner row */}
          <div className="flex items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={owner?.name ?? null} email={owner?.email ?? ""} />
              <div className="min-w-0">
                <p className="truncate font-medium text-zinc-800">
                  {owner?.name || owner?.email}
                  {!account.isMember && (
                    <span className="ml-2 text-xs font-normal text-zinc-400">You</span>
                  )}
                </p>
                <p className="truncate text-xs text-zinc-500">{owner?.email}</p>
              </div>
            </div>
            <span className={`badge ${ROLE_BADGE.owner}`}>Owner</span>
          </div>

          {/* Member rows */}
          {memberships.map((m, i) => {
            const role = isRole(m.role) ? m.role : "developer";
            const isSelf = m.member.id === account.user.id;
            const suspended = m.status === "suspended";
            return (
              <div
                key={m.id}
                className="reveal flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                style={{ "--i": i + 1 } as CSSProperties}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={m.member.name} email={m.member.email} />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-800">
                      {m.member.name || m.member.email}
                      {isSelf && (
                        <span className="ml-2 text-xs font-normal text-zinc-400">You</span>
                      )}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {m.member.email} · joined {m.createdAt.toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {suspended && <span className="badge badge-red">Suspended</span>}

                  {canManage && !isSelf ? (
                    <>
                      <form action={changeMemberRoleAction} className="flex items-center gap-1.5">
                        <input type="hidden" name="membershipId" value={m.id} />
                        <select name="role" defaultValue={role} className="select w-auto py-1.5 text-sm">
                          {ASSIGNABLE_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </option>
                          ))}
                        </select>
                        <SubmitButton pendingText="…" className="btn btn-secondary btn-sm">
                          Update
                        </SubmitButton>
                      </form>

                      <form action={setMemberStatusAction}>
                        <input type="hidden" name="membershipId" value={m.id} />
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

                      <form action={removeMemberAction}>
                        <input type="hidden" name="membershipId" value={m.id} />
                        <ConfirmButton
                          message={`Remove ${m.member.email} from the workspace?`}
                          pendingText="Removing…"
                          className="btn btn-ghost btn-sm text-red-600"
                        >
                          Remove
                        </ConfirmButton>
                      </form>
                    </>
                  ) : (
                    <span className={`badge ${ROLE_BADGE[role]}`}>{ROLE_LABEL[role]}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Members can leave the workspace */}
      {account.isMember && (
        <section className="card card-pad flex flex-col gap-3 border-red-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-zinc-800">Leave this workspace</h2>
            <p className="mt-0.5 text-sm text-zinc-500">
              You&apos;ll lose access to its sites and posts. The owner can re-invite you later.
            </p>
          </div>
          <form action={leaveWorkspaceAction}>
            <ConfirmButton
              message="Leave this workspace? You'll lose access to its sites."
              pendingText="Leaving…"
              className="btn btn-secondary btn-sm text-red-600"
            >
              Leave workspace
            </ConfirmButton>
          </form>
        </section>
      )}
    </div>
  );
}
