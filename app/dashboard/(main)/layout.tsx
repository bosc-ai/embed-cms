import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Sidebar from "@/components/Sidebar";

export default async function MainDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const sites = await prisma.site.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, themeColor: true },
  });

  return (
    <div className="md:flex md:min-h-screen">
      <Sidebar
        email={user.email}
        isAdmin={user.role === "superadmin"}
        sites={sites}
      />
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-4xl px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
