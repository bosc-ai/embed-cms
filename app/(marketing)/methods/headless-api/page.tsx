"use client";

import React, { useState, useEffect, Suspense } from "react";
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
    return <div className="text-center text-zinc-500 py-12">Querying REST API endpoint...</div>;
  }

  if (error) {
    return <div className="text-center text-red-400 py-12">Error: {error}</div>;
  }

  if (activePost) {
    return (
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => setActivePost(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition mb-6"
        >
          &larr; Back to all posts
        </button>
        <span className="inline-block rounded bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-xs font-bold mb-4">
          {activePost.type.toUpperCase()}
        </span>
        <h2 className="text-3xl font-extrabold text-white leading-tight mb-2">{activePost.title}</h2>
        <div className="text-xs text-zinc-500 mb-6">
          Published {new Date(activePost.publishedAt || activePost.createdAt).toLocaleDateString()}
        </div>
        <div 
          className="prose prose-invert max-w-none text-zinc-400 leading-relaxed space-y-4"
          dangerouslySetInnerHTML={{ __html: activePost.content }}
        />
      </div>
    );
  }

  return (
    <div>
      {posts.length === 0 ? (
        <div className="text-center text-zinc-500 py-12">No posts found for this site key.</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-3">
          {posts.map((post) => (
            <div
              key={post.id}
              onClick={() => fetchPostDetail(post.slug)}
              className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 hover:border-zinc-800 transition cursor-pointer flex flex-col justify-between"
            >
              <div>
                <span className="inline-block rounded bg-emerald-950 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold mb-3">
                  {post.type.toUpperCase()}
                </span>
                <h3 className="text-base font-bold text-white mb-2 line-clamp-2">{post.title}</h3>
                <p className="text-xs text-zinc-500 line-clamp-3 mb-4">{post.excerpt || ""}</p>
              </div>
              <span className="text-[10px] text-zinc-600 block border-t border-zinc-900 pt-3">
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
    <div className="relative isolate overflow-hidden bg-zinc-950 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-6">
        {/* Page title */}
        <div className="mb-16">
          <Link href="/methods" className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition">
            &larr; Back to Methods
          </Link>
          <span className="block text-xs font-bold uppercase tracking-widest text-emerald-500 mt-4">METHOD 2: HEADLESS JSON API</span>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            JSON REST API Integration
          </h1>
          <p className="mt-4 text-lg text-zinc-400 max-w-3xl">
            Retrieve raw JSON post payloads from our endpoints and build completely custom layouts using React, Vue, Next.js, or mobile frameworks.
          </p>
        </div>

        {/* Documentation Section */}
        <section className="grid gap-12 md:grid-cols-2 items-start mb-16 border-t border-zinc-900 pt-16">
          <div className="space-y-6 text-zinc-400 leading-relaxed text-sm">
            <h2 className="text-xl font-bold text-white">API Endpoint Specs</h2>
            <div className="space-y-4">
              <div>
                <p className="font-semibold text-zinc-300">1. Fetch Post List</p>
                <pre className="mt-1.5 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-xs font-mono text-zinc-400">
                  <code>GET /api/v1/posts?site=YOUR_KEY</code>
                </pre>
              </div>
              <div>
                <p className="font-semibold text-zinc-300">2. Fetch Single Post Details</p>
                <pre className="mt-1.5 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-xs font-mono text-zinc-400">
                  <code>GET /api/v1/posts/:slug?site=YOUR_KEY</code>
                </pre>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 mb-3">Sample React/Next.js Code</h3>
            <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-2xl">
              <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-red-500/30" />
                <span className="h-3 w-3 rounded-full bg-yellow-500/30" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/30" />
                <span className="ml-2 text-xs font-mono text-zinc-500">BlogPage.tsx</span>
              </div>
              <pre className="overflow-x-auto p-6 text-[10px] leading-relaxed text-zinc-300 font-mono">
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
        </section>

        {/* Live Demo Section */}
        <section className="border-t border-zinc-900 pt-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-white">Live Headless API Rendering Demo</h2>
            <p className="text-zinc-400 mt-2">The grid below makes fetch requests to our JSON endpoint and mounts the posts client-side.</p>
          </div>
          <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-6 md:p-8">
            <Suspense fallback={<div className="text-center text-zinc-500">Loading blog API...</div>}>
              <ApiDemo />
            </Suspense>
          </div>
        </section>
      </div>
    </div>
  );
}
