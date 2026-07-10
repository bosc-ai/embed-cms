import Logo from "@/components/Logo";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/methods", label: "Methods" },
  { href: "/resources", label: "Resources" },
];

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col bg-[#fdfdfc] text-[#18181b] antialiased selection:bg-[#dcfce7] selection:text-[#14532d]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[#ececec] bg-[#fdfdfc]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[60px] max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.02em] text-[#18181b] transition hover:opacity-90">
            <Logo size={22} />
            <span>
              Embed<span className="text-brand">CMS</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-[#52525b] md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="transition hover:text-[#18181b]">
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            {user ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-[#18181b] px-3.5 py-[7px] text-[13.5px] font-semibold text-white transition hover:bg-[#333]"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden text-[13.5px] font-medium text-[#52525b] transition hover:text-[#18181b] sm:inline-block">
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-[#18181b] px-3.5 py-[7px] text-[13.5px] font-semibold text-white transition hover:bg-[#333]"
                >
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-[#ececec] bg-[#fdfdfc]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 sm:flex-row">
          <Link href="/" className="flex items-center gap-2 text-[13px] font-bold text-[#18181b]">
            <Logo size={18} />
            <span>
              Embed<span className="text-brand">CMS</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-[#a1a1aa]">
            <span>© 2026 EmbedCMS</span>
            <Link href="/privacy" className="transition hover:text-[#52525b]">Privacy</Link>
            <Link href="/terms" className="transition hover:text-[#52525b]">Terms</Link>
            <Link href="/refunds" className="transition hover:text-[#52525b]">Refunds</Link>
            <Link href="/contact" className="transition hover:text-[#52525b]">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
