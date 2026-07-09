import Link from "next/link";
import { HandWavingIcon } from "@phosphor-icons/react/dist/ssr";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getValidInvite } from "@/lib/invites";
import { ROLE_BADGE, ROLE_LABEL, ROLE_BLURB, isRole } from "@/lib/roles";
import Logo from "@/components/Logo";
import AcceptInvite from "@/components/team/AcceptInvite";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await getValidInvite(token);
  const valid = Boolean(invite);

  const owner = invite
    ? await prisma.user.findUnique({
        where: { id: invite.ownerId },
        select: { name: true, email: true },
      })
    : null;

  const user = await getCurrentUser();
  const role = invite && isRole(invite.role) ? invite.role : "developer";
  const workspaceName = owner?.name || owner?.email?.split("@")[0] || "a workspace";

  return (
    <div className="mx-auto mt-20 w-full max-w-md px-6">
      <Link
        href="/"
        className="flex items-center justify-center gap-2 text-lg font-bold tracking-tight"
      >
        <Logo size={30} />
        <span>
          Embed<span className="text-brand">CMS</span>
        </span>
      </Link>

      <div className="card mt-6 p-7 text-center">
        {!valid ? (
          <>
            <h1 className="text-xl font-bold">Invitation unavailable</h1>
            <p className="mt-2 text-sm text-zinc-500">
              This invite link is invalid, has already been used, or has expired.
              Ask whoever invited you to send a fresh one.
            </p>
            <Link href="/dashboard" className="btn btn-secondary mt-6">
              Go to dashboard
            </Link>
          </>
        ) : (
          <>
            <span className="grid mx-auto h-12 w-12 place-items-center rounded-full bg-brand/10 text-brand">
              <HandWavingIcon size={24} weight="duotone" />
            </span>
            <h1 className="mt-4 text-xl font-bold">
              Join {workspaceName}&apos;s workspace
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              You&apos;ve been invited to collaborate in EmbedCMS as
            </p>
            <p className="mt-3 flex items-center justify-center gap-2">
              <span className={`badge ${ROLE_BADGE[role]}`}>{ROLE_LABEL[role]}</span>
            </p>
            <p className="mt-1 text-xs text-zinc-400">{ROLE_BLURB[role]}</p>

            <div className="mt-6">
              {user ? (
                <>
                  <AcceptInvite token={token} />
                  <p className="mt-3 text-xs text-zinc-400">
                    Signed in as {user.email}
                  </p>
                </>
              ) : (
                <div className="space-y-3">
                  <Link
                    href={`/signup?next=${encodeURIComponent(`/invite/${token}`)}`}
                    className="btn btn-primary w-full"
                  >
                    Create an account to join
                  </Link>
                  <Link
                    href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
                    className="btn btn-secondary w-full"
                  >
                    I already have an account
                  </Link>
                  <p className="text-xs text-zinc-400">
                    Invited to <strong>{invite!.email}</strong>
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
