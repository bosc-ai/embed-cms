"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SquaresFourIcon,
  UsersThreeIcon,
  LifebuoyIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react/dist/ssr";
import { logoutAction } from "@/lib/actions";
import Logo from "@/components/Logo";
import ConfirmButton from "@/components/ConfirmButton";
import { ROLE_BADGE, ROLE_LABEL, type Role } from "@/lib/roles";
import { PLANS, PLAN_BADGE, type PlanTier } from "@/lib/plans";

type SiteNav = { id: string; name: string; themeColor: string };

export default function Sidebar({
  email,
  isAdmin,
  sites,
  role,
  isMember,
  canViewTeam,
  plan,
}: {
  email: string;
  isAdmin: boolean;
  sites: SiteNav[];
  role: Role;
  isMember: boolean;
  canViewTeam: boolean;
  plan: PlanTier;
}) {
  const pathname = usePathname();
  const onDashboardHome = pathname === "/dashboard";

  return (
    <aside className="flex flex-col border-b border-[var(--border)] bg-white md:sticky md:top-0 md:h-screen md:w-64 md:flex-shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center gap-2 px-5 py-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-lg font-bold tracking-tight"
        >
          <Logo size={26} />
          <span>
            Embed<span className="text-brand">CMS</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <Link
          href="/dashboard"
          className={`nav-item ${onDashboardHome ? "nav-item-active" : ""}`}
        >
          <SquaresFourIcon size={18} className="shrink-0" /> All sites
        </Link>

        {canViewTeam && (
          <Link
            href="/dashboard/team"
            className={`nav-item ${pathname.startsWith("/dashboard/team") ? "nav-item-active" : ""}`}
          >
            <UsersThreeIcon size={18} className="shrink-0" /> Team
          </Link>
        )}

        <Link
          href="/dashboard/support"
          className={`nav-item ${pathname.startsWith("/dashboard/support") ? "nav-item-active" : ""}`}
        >
          <LifebuoyIcon size={18} className="shrink-0" /> Help &amp; support
        </Link>

        {sites.length > 0 && (
          <div className="pt-3">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              {isMember ? "Workspace sites" : "Your sites"}
            </p>
            {sites.map((s) => {
              const active = pathname.startsWith(`/dashboard/sites/${s.id}`);
              return (
                <Link
                  key={s.id}
                  href={`/dashboard/sites/${s.id}`}
                  className={`nav-item ${active ? "nav-item-active" : ""}`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: s.themeColor }}
                  />
                  <span className="truncate">{s.name}</span>
                </Link>
              );
            })}
          </div>
        )}

        {isAdmin && (
          <div className="pt-3">
            <Link
              href="/admin"
              className={`nav-item ${pathname.startsWith("/admin") ? "nav-item-active" : ""}`}
            >
              <ShieldCheckIcon size={18} className="shrink-0" /> Super admin
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        <Link
          href={isAdmin ? "/admin" : "/pricing"}
          className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs transition hover:bg-zinc-100"
        >
          <span className="text-zinc-500">Plan</span>
          {isAdmin ? (
            <span className="badge plan-admin">Unlimited</span>
          ) : (
            <span className={`badge ${PLAN_BADGE[plan]}`}>{PLANS[plan].name}</span>
          )}
        </Link>
        <div className="flex items-center justify-between gap-2 px-3 pb-2">
          <p className="truncate text-xs text-zinc-500">{email}</p>
          <span className={`badge ${ROLE_BADGE[role]} shrink-0`}>
            {ROLE_LABEL[role]}
          </span>
        </div>
        <form action={logoutAction}>
          <ConfirmButton
            message="You'll need to sign in again to get back to your dashboard."
            pendingText="Logging out…"
            className="btn btn-secondary btn-sm w-full"
            tone="default"
          >
            Log out
          </ConfirmButton>
        </form>
      </div>
    </aside>
  );
}
