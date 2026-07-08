import Logo from "@/components/Logo";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100 antialiased selection:bg-emerald-500 selection:text-black">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl h-16 items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white hover:opacity-90 transition">
            <Logo size={28} />
            <span>
              Embed<span className="text-emerald-500">CMS</span>
            </span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <Link href="/how-it-works" className="hover:text-emerald-500 transition">How It Works</Link>
            <Link href="/features" className="hover:text-emerald-500 transition">Features</Link>
            <Link href="/pricing" className="hover:text-emerald-500 transition">Pricing</Link>
            <Link href="/case-studies" className="hover:text-emerald-500 transition">Case Studies</Link>
            <Link href="/methods" className="hover:text-emerald-500 transition">Methods</Link>
            <Link href="/resources" className="hover:text-emerald-500 transition">Resources</Link>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link href="/dashboard" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="hidden sm:inline-block text-sm font-medium text-zinc-400 hover:text-white transition">
                  Log in
                </Link>
                <Link href="/signup" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800 bg-zinc-950 py-12 text-zinc-400">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3 pb-8 border-b border-zinc-800">
            {/* Col 1 */}
            <div>
              <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
                <Logo size={28} />
                <span>
                  Embed<span className="text-emerald-500">CMS</span>
                </span>
              </Link>
              <p className="mt-3 text-sm leading-relaxed text-zinc-500 max-w-xs">
                The headless CMS that embeds anywhere in 2 minutes. Publish articles, resources, and updates to any tech stack seamlessly.
              </p>
              <Link href="/signup" className="mt-4 inline-flex rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition">
                Get Started Free
              </Link>
            </div>

            {/* Col 2 */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-3">Product</p>
              <ul className="space-y-2 text-sm">
                <li><Link href="/how-it-works" className="hover:text-emerald-500 transition">How It Works</Link></li>
                <li><Link href="/features" className="hover:text-emerald-500 transition">Features</Link></li>
                <li><Link href="/pricing" className="hover:text-emerald-500 transition">Pricing</Link></li>
                <li><Link href="/case-studies" className="hover:text-emerald-500 transition">Case Studies</Link></li>
              </ul>
            </div>

            {/* Col 3 */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-3">Company</p>
              <ul className="space-y-2 text-sm">
                <li><Link href="/about" className="hover:text-emerald-500 transition">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-emerald-500 transition">Contact</Link></li>
                <li><Link href="/methods" className="hover:text-emerald-500 transition">Methods</Link></li>
                <li>
                  <span className="text-zinc-500">Blog</span>
                  <span className="ml-2 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-400">SOON</span>
                </li>
                <li>
                  <span className="text-zinc-500">Articles</span>
                  <span className="ml-2 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-400">SOON</span>
                </li>
                <li><Link href="/resources" className="hover:text-emerald-500 transition">Resources</Link></li>
              </ul>
              <div className="mt-4 text-xs text-zinc-500">
                <p>support@embedcms.com</p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-zinc-500">
            <p>&copy; 2026 EmbedCMS. All rights reserved.</p>
            <div className="flex gap-4">
              <Link href="/privacy" className="hover:text-zinc-300 transition">Privacy</Link>
              <Link href="/terms" className="hover:text-zinc-300 transition">Terms</Link>
              <Link href="/refunds" className="hover:text-zinc-300 transition">Refunds</Link>
              <Link href="/delivery" className="hover:text-zinc-300 transition">Delivery</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
