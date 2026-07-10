"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  type: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

type PostsState = {
  siteKey: string;
  posts: Post[];
  error: string | null;
};

function ApiDemo() {
  const searchParams = useSearchParams();
  const siteKey = searchParams.get("site") || "pub_demo";

  const [postsState, setPostsState] = useState<PostsState>({
    siteKey: "",
    posts: [],
    error: null,
  });
  const [activePost, setActivePost] = useState<Post | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/v1/posts?site=${siteKey}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch posts from API");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setPostsState({
          siteKey,
          posts: data.posts || [],
          error: null,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setPostsState({
          siteKey,
          posts: [],
          error: err.message,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [siteKey]);

  const fetchPostDetail = (slug: string) => {
    setDetailLoading(true);
    setDetailError(null);
    fetch(`/api/v1/posts/${slug}?site=${siteKey}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch post details");
        return res.json();
      })
      .then((data) => {
        setActivePost(data.post || null);
        setDetailLoading(false);
      })
      .catch((err) => {
        setDetailError(err.message);
        setDetailLoading(false);
      });
  };

  const posts = postsState.siteKey === siteKey ? postsState.posts : [];
  const error = detailError || (postsState.siteKey === siteKey ? postsState.error : null);
  const loading = postsState.siteKey !== siteKey || detailLoading;

  if (loading && !activePost) {
    return <div className="py-12 text-center text-[15px] text-[#a1a1aa]">Querying REST API endpoint...</div>;
  }

  if (error) {
    return <div className="py-12 text-center text-[15px] text-[#dc2626]">Error: {error}</div>;
  }

  if (activePost) {
    return (
      <div className="mx-auto max-w-2xl">
        <button
          onClick={() => setActivePost(null)}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#167a45] transition hover:text-[#0e5c33]"
        >
          &larr; Back to all posts
        </button>
        <span className="num mb-4 inline-block rounded border border-[#d3ead9] bg-[#f0fdf4] px-2 py-0.5 text-xs font-bold text-[#167a45]">
          {activePost.type.toUpperCase()}
        </span>
        <h2 className="mb-2 text-3xl font-extrabold leading-tight text-[#18181b]">{activePost.title}</h2>
        <div className="mb-6 text-xs text-[#a1a1aa]">
          Published {new Date(activePost.publishedAt || activePost.createdAt).toLocaleDateString()}
        </div>
        <div
          className="prose max-w-none space-y-4 leading-relaxed text-[#52525b]"
          dangerouslySetInnerHTML={{ __html: activePost.content }}
        />
      </div>
    );
  }

  return (
    <div>
      {posts.length === 0 ? (
        <div className="py-12 text-center text-[15px] text-[#a1a1aa]">No posts found for this site key.</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-3">
          {posts.map((post) => (
            <div
              key={post.id}
              onClick={() => fetchPostDetail(post.slug)}
              className="flex cursor-pointer flex-col justify-between rounded-xl border border-[#e4e4e7] bg-white p-6 transition hover:border-[#c9c9cd]"
            >
              <div>
                <span className="num mb-3 inline-block rounded border border-[#d3ead9] bg-[#f0fdf4] px-1.5 py-0.5 text-[10px] font-bold text-[#167a45]">
                  {post.type.toUpperCase()}
                </span>
                <h3 className="mb-2 line-clamp-2 text-base font-bold text-[#18181b]">{post.title}</h3>
                <p className="mb-4 line-clamp-3 text-xs text-[#71717a]">{post.excerpt || ""}</p>
              </div>
              <span className="block border-t border-[#ececec] pt-3 text-[10px] text-[#a1a1aa]">
                Updated {new Date(post.updatedAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HeadlessApiGuide() {
  return (
    <>
      {/* Page title */}
      <section className="border-b border-[#ececec] px-6 pb-14 pt-16">
        <div className="mx-auto max-w-[1000px]">
          <Link href="/methods" className="text-[13px] font-semibold text-[#167a45] transition hover:text-[#0e5c33]">
            ← Back to methods
          </Link>
          <p className="ledger-label mt-5 text-[#167a45]">METHOD 2: HEADLESS JSON API</p>
          <h1 className="mt-2 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] text-[#18181b] sm:text-[44px]">
            JSON REST API Integration
          </h1>
          <p className="mt-4 max-w-[640px] text-[17px] leading-[1.6] text-[#52525b]">
            Retrieve raw JSON post payloads from our endpoints and build completely custom layouts using React, Vue, Next.js, or mobile frameworks.
          </p>
        </div>
      </section>

      {/* Documentation Section */}
      <section className="border-b border-[#ececec] px-6 py-16">
        <div className="mx-auto grid max-w-[1000px] items-start gap-12 md:grid-cols-2">
          <div className="space-y-6 text-sm leading-relaxed text-[#52525b]">
            <h2 className="text-[18px] font-bold text-[#18181b]">API Endpoint Specs</h2>
            <div className="space-y-4">
              <div>
                <p className="text-[14px] font-semibold text-[#3f3f46]">1. Fetch Post List</p>
                <pre className="num mt-1.5 overflow-x-auto rounded-lg border border-[#e4e4e7] bg-[#fafaf9] p-3 text-xs text-[#3f3f46]">
                  <code>GET /api/v1/posts?site=YOUR_KEY</code>
                </pre>
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#3f3f46]">2. Fetch Single Post Details</p>
                <pre className="num mt-1.5 overflow-x-auto rounded-lg border border-[#e4e4e7] bg-[#fafaf9] p-3 text-xs text-[#3f3f46]">
                  <code>GET /api/v1/posts/:slug?site=YOUR_KEY</code>
                </pre>
              </div>
            </div>
          </div>

          <div>
            <p className="ledger-label mb-3 text-[#a1a1aa]">Sample React/Next.js Code</p>
            <div className="overflow-hidden rounded-[10px] border border-[#e4e4e7] bg-white">
              <div className="flex items-center gap-2 border-b border-[#ececec] bg-[#fafaf9] px-3.5 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#e4e4e7]" />
                <span className="num ml-2 text-[11px] text-[#a1a1aa]">BlogPage.tsx</span>
              </div>
              <pre className="m-0 overflow-x-auto p-4 num text-[11.5px] leading-[1.7] text-[#3f3f46]">
                <code>{`async function BlogPage() {
  const res = await fetch('https://embedcms.com/api/v1/posts?site=YOUR_KEY', {
    next: { revalidate: 3600 } // Cache hourly
  });
  const { posts } = await res.json();

  return (
    <div className="grid gap-6">
      {posts.map(post => (
        <article key={post.id}>
          <h2>{post.title}</h2>
          <p>{post.excerpt}</p>
        </article>
      ))}
    </div>
  );
}`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Live Demo Section */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-[1000px]">
          <div className="mb-8 text-center">
            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#18181b]">Live Headless API Rendering Demo</h2>
            <p className="mt-2 text-[14px] text-[#71717a]">The grid below makes fetch requests to our JSON endpoint and mounts the posts client-side.</p>
          </div>
          <div className="rounded-2xl border border-[#e4e4e7] bg-white p-6 md:p-8">
            <Suspense fallback={<div className="text-center text-[15px] text-[#a1a1aa]">Loading blog API...</div>}>
              <ApiDemo />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
