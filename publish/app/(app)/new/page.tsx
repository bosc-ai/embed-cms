import { requireUser } from "@/lib/auth";
import { COLLECTIONS, getCollection } from "@/lib/config";
import Editor from "@/components/Editor";

export const dynamic = "force-dynamic";

export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const username = await requireUser();
  const sp = await searchParams;
  const collection = sp.c && getCollection(sp.c) ? sp.c : COLLECTIONS[0].key;
  const collections = COLLECTIONS.map((c) => ({ key: c.key, path: c.path, title: c.title }));

  return <Editor mode="new" username={username} collections={collections} initialCollection={collection} />;
}
