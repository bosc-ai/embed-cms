"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/actions";
import Logo from "@/components/Logo";
import ConfirmButton from "@/components/ConfirmButton";

type SiteNav = { id: string; name: string; themeColor: string };

export default function Sidebar({
  email,
  isAdmin,
  sites,
}: {
  email: string;
  isAdmin: boolean;
  sites: SiteNav[];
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
          <span aria-hidden>🗂️</span> All sites
        </Link>

        {sites.length > 0 && (
          <div className="pt-3">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Your sites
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
              <span aria-hidden>🛡️</span> Super admin
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        <p className="truncate px-3 pb-2 text-xs text-zinc-500">{email}</p>
        <form action={logoutAction}>
          <ConfirmButton
            message="Are you sure you want to log out?"
            pendingText="Logging out…"
            className="btn btn-secondary btn-sm w-full"
          >
            Log out
          </ConfirmButton>
        </form>
      </div>
    </aside>
  );
}
