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
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { PLANS, type PlanTier } from "@/lib/plans";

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
  const initial = email.trim()[0]?.toUpperCase() ?? "?";

  return (
    <aside className="flex flex-col border-b border-[#ececec] bg-[#fafaf9] md:sticky md:top-0 md:h-screen md:w-[240px] md:flex-shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center gap-2 px-5 py-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.02em] text-[#18181b]"
        >
          <Logo size={22} />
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
          <div className="pt-4">
            <p className="ledger-label px-3 pb-1.5">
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

      <div className="border-t border-[#ececec] p-3">
        <div className="mb-2 flex items-center gap-2.5 px-1.5 py-1">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand/10 text-[12px] font-bold text-[#14532d]">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-[#18181b]">{email}</p>
            <p className="text-[11px] text-[#a1a1aa]">{ROLE_LABEL[role]}</p>
          </div>
          <Link href={isAdmin ? "/admin" : "/pricing"} className="shrink-0" title="Plan">
            <span
              className={`num rounded-full px-2 py-[3px] text-[9.5px] font-bold uppercase tracking-[0.05em] ${
                isAdmin
                  ? "bg-brand text-white"
                  : "border border-[#d3ead9] bg-[#f0fdf4] text-[#167a45]"
              }`}
            >
              {isAdmin ? "Unlimited" : PLANS[plan].name}
            </span>
          </Link>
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
