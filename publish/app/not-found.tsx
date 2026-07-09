import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f8fa] px-4 text-center">
      <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900">Page not found</h1>
      <p className="mt-1 text-sm text-zinc-500">That page doesn&apos;t exist in your studio.</p>
      <Link href="/" className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700">
        Back to dashboard
      </Link>
    </div>
  );
}
