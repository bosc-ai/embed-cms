import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/account";
import { prisma } from "@/lib/db";
import { blogUrls } from "@/lib/blog";
import { originFromHeaders } from "@/lib/reqUrl";
import PostEditor from "@/components/PostEditor";

export default async function NewPostPage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const account = await requireAccount();
  const { siteId } = await params;

  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: account.ownerId },
    select: { id: true, publicKey: true, blogBaseUrl: true },
  });
  if (!site) notFound();

  const origin = await originFromHeaders();
  const liveBaseUrl = blogUrls({
    blogBaseUrl: site.blogBaseUrl,
    key: site.publicKey,
    fallbackOrigin: origin,
  }).indexUrl;
  const hostedUrl = `${origin}/sites/${site.publicKey}/blog`;

  return <PostEditor siteId={site.id} liveBaseUrl={liveBaseUrl} hostedUrl={hostedUrl} />;
}
