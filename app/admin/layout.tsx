import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr";
import Logo from "@/components/Logo";
import ConfirmButton from "@/components/ConfirmButton";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireSuperAdmin();

  return (
    <div className="flex-1">
      <header className="border-b border-[var(--border)] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
              <Logo size={26} />
              <span>
                Embed<span className="text-brand">CMS</span>
              </span>
            </span>
            <span className="badge badge-zinc inline-flex items-center gap-1">
              <ShieldCheckIcon size={13} weight="fill" /> Super admin
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/dashboard" className="btn btn-ghost btn-sm">
              My dashboard
            </Link>
            <span className="hidden text-zinc-500 sm:inline">{user.email}</span>
            <form action={logoutAction}>
              <ConfirmButton
                message="You'll need to sign in again to get back to the panel."
                pendingText="Logging out…"
                className="btn btn-secondary btn-sm"
                tone="default"
              >
                Log out
              </ConfirmButton>
            </form>
          </div>
        </div>
      </header>
      <AdminNav />
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
