"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/support", label: "Support" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <div className="border-b border-[var(--border)] bg-white">
      <nav className="mx-auto flex max-w-6xl gap-1 px-6">
        {TABS.map((t) => {
          const active = t.exact
            ? pathname === t.href
            : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`-mb-px border-b-2 px-3 py-3 text-sm font-medium transition ${
                active
                  ? "border-brand text-brand"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
