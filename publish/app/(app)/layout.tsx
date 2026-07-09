import { requireUser } from "@/lib/auth";

// Guards every route in the app group — a signed-out visitor is redirected.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <div className="min-h-screen bg-[#f7f8fa]">{children}</div>;
}
