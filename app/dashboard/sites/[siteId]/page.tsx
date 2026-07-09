import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/account";
import { prisma } from "@/lib/db";
import ContentStudioDashboard from "@/components/ContentStudioDashboard";

async function getBaseUrl() {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function SitePage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const account = await requireAccount();
  const { siteId } = await params;

  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: account.ownerId },
    include: { posts: { orderBy: { updatedAt: "desc" } } },
  });
  if (!site) notFound();

  const baseUrl = await getBaseUrl();

  // Serialize Prisma Date objects to ISO strings to avoid client-component serialization errors
  const serializedSite = {
    ...site,
    posts: site.posts.map((post) => ({
      ...post,
      publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
    })),
  };

  return (
    <ContentStudioDashboard
      site={serializedSite}
      baseUrl={baseUrl}
      user={{
        name: account.user.name || account.user.email.split("@")[0],
        email: account.user.email,
      }}
    />
  );
}
