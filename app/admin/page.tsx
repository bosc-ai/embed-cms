import { requireSuperAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { adminDeleteSiteAction, adminDeleteUserAction } from "@/lib/actions";
import ConfirmButton from "@/components/ConfirmButton";

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card card-pad">
      <p className="text-3xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 text-sm text-zinc-500">{label}</p>
    </div>
  );
}

export default async function AdminPage() {
  await requireSuperAdmin();

  const [userCount, siteCount, postCount, publishedCount, users, sites] =
    await Promise.all([
      prisma.user.count(),
      prisma.site.count(),
      prisma.post.count(),
      prisma.post.count({ where: { status: "published" } }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { sites: true } } },
      }),
      prisma.site.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { email: true } },
          _count: { select: { posts: true } },
        },
      }),
    ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform overview</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Everything across every account on EmbedCMS.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Users" value={userCount} />
        <Stat label="Sites" value={siteCount} />
        <Stat label="Posts" value={postCount} />
        <Stat label="Published" value={publishedCount} />
      </div>

      {/* Users */}
      <section>
        <h2 className="mb-3 font-semibold">Users</h2>
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--border)] bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Sites</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium">{u.email}</td>
                  <td className="px-5 py-3 text-zinc-500">{u.name ?? "—"}</td>
                  <td className="px-5 py-3">
                    {u.role === "superadmin" ? (
                      <span className="badge badge-sky">admin</span>
                    ) : (
                      <span className="badge badge-zinc">user</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-zinc-500">{u._count.sites}</td>
                  <td className="px-5 py-3 text-zinc-500">
                    {u.createdAt.toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {u.role !== "superadmin" && (
                      <form action={adminDeleteUserAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <ConfirmButton
                          message={`Delete ${u.email} and ALL their sites & posts? This cannot be undone.`}
                          className="text-xs font-medium text-red-600 hover:text-red-700"
                        >
                          Delete
                        </ConfirmButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sites */}
      <section>
        <h2 className="mb-3 font-semibold">Sites</h2>
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--border)] bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3 font-medium">Site</th>
                <th className="px-5 py-3 font-medium">Owner</th>
                <th className="px-5 py-3 font-medium">Domain</th>
                <th className="px-5 py-3 font-medium">Posts</th>
                <th className="px-5 py-3 font-medium">Key</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {sites.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ background: s.themeColor }}
                      />
                      <span className="font-medium">{s.name}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-500">{s.user.email}</td>
                  <td className="px-5 py-3 text-zinc-500">{s.domain ?? "—"}</td>
                  <td className="px-5 py-3 text-zinc-500">{s._count.posts}</td>
                  <td className="px-5 py-3">
                    <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-700">
                      {s.publicKey}
                    </code>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <form action={adminDeleteSiteAction}>
                      <input type="hidden" name="siteId" value={s.id} />
                      <ConfirmButton
                        message={`Delete site "${s.name}" and all its posts? This cannot be undone.`}
                        className="text-xs font-medium text-red-600 hover:text-red-700"
                      >
                        Delete
                      </ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
