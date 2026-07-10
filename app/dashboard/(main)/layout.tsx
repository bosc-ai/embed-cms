import { requireAccount } from "@/lib/account";
import { prisma } from "@/lib/db";
import { can } from "@/lib/roles";
import Sidebar from "@/components/Sidebar";

export default async function MainDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await requireAccount();
  const sites = await prisma.site.findMany({
    where: { userId: account.ownerId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, themeColor: true },
  });

  return (
    <div className="md:flex md:min-h-screen">
      <Sidebar
        email={account.user.email}
        isAdmin={account.user.role === "superadmin"}
        sites={sites}
        role={account.role}
        isMember={account.isMember}
        canViewTeam={can(account.role, "view_team")}
        plan={account.plan}
      />
      <main className="min-w-0 flex-1 bg-[#fdfdfc]">
        <div className="mx-auto max-w-6xl px-6 py-8 sm:px-8">{children}</div>
      </main>
    </div>
  );
}
