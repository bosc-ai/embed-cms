"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import SignOutButton from "./SignOutButton";

export type PostSummary = {
  collection: string;
  slug: string;
  url: string;
  title: string;
  description: string;
  date: string;
  draft: boolean;
  cover: string | null;
  readTime: number;
  error: string | null;
};

type CollectionMeta = { key: string; path: string; title: string };

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

function fmtDate(date: string) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function Icon({ path, className = "h-[18px] w-[18px]" }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
const P = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM14 14h6v6h-6zM4 14h6v6H4z",
  doc: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6",
  plus: "M12 5v14M5 12h14",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  edit: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z",
  live: "M20 6L9 17l-5-5",
};

export default function Dashboard({
  username,
  posts,
  collections,
}: {
  username: string;
  posts: PostSummary[];
  collections: CollectionMeta[];
}) {
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");

  const titleOf = (key: string) => collections.find((c) => c.key === key)?.title ?? key;

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: posts.length };
    for (const c of collections) m[c.key] = posts.filter((p) => p.collection === c.key).length;
    return m;
  }, [posts, collections]);

  const published = posts.filter((p) => !p.draft).length;
  const drafts = posts.filter((p) => p.draft).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (active !== "all" && p.collection !== active) return false;
      if (q) return p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      return true;
    });
  }, [posts, active, query]);

  const stats = [
    { label: "Total posts", value: posts.length },
    { label: "Published", value: published },
    { label: "Drafts", value: drafts },
  ];

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-zinc-100 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
              <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
            </svg>
          </span>
          <span className="text-[15px] font-bold tracking-tight text-zinc-900">Publish</span>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          <button
            onClick={() => setActive("all")}
            className={cx(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active === "all" ? "bg-emerald-50 text-emerald-700" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
            )}
          >
            <Icon path={P.grid} />
            <span className="flex-1 text-left">All posts</span>
            <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-500">{counts.all}</span>
          </button>

          <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Sections</p>
          {collections.map((c) => (
            <button
              key={c.key}
              onClick={() => setActive(c.key)}
              className={cx(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active === c.key ? "bg-emerald-50 text-emerald-700" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
              )}
            >
              <Icon path={P.doc} />
              <span className="flex-1 truncate text-left">{c.title}</span>
              <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-500">{counts[c.key] ?? 0}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 p-3">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-zinc-900">{username}</p>
            <p className="text-[11px] text-zinc-400">Writer</p>
          </div>
          <SignOutButton />
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-b border-zinc-200 bg-white px-4 sm:px-6">
          <div className="relative hidden max-w-md flex-1 sm:block">
            <Icon path={P.search} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search posts…"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white"
            />
          </div>
          <div className="ml-auto flex items-center gap-2 sm:hidden">
            <SignOutButton />
          </div>
          <Link
            href="/new"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 sm:ml-0"
          >
            <Icon path={P.plus} className="h-4 w-4" /> <span className="hidden sm:inline">New post</span>
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="fade-in mx-auto max-w-6xl space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Welcome back, {username} 👋</h1>
              <p className="mt-1 text-sm text-zinc-500">Write a page, preview it, and publish to your site.</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              {stats.map((s) => (
                <div key={s.label} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{s.label}</p>
                  <p className="mt-1 text-3xl font-bold tabular-nums text-zinc-900">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Section tabs (mobile-friendly duplicate of sidebar) */}
            <div className="flex flex-wrap items-center gap-1 lg:hidden">
              {[{ key: "all", title: "All" }, ...collections].map((c) => (
                <button
                  key={c.key}
                  onClick={() => setActive(c.key)}
                  className={cx(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    active === c.key ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-100",
                  )}
                >
                  {c.title}
                </button>
              ))}
            </div>

            {/* Table / empty state */}
            {posts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-white px-6 py-20 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Icon path={P.edit} className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-bold text-zinc-800">Write your first post</h3>
                <p className="mt-1.5 max-w-sm text-sm text-zinc-500">
                  Nothing here yet. Start a draft, add a title, and publish it to your site.
                </p>
                <Link href="/new" className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700">
                  <Icon path={P.plus} className="h-4 w-4" /> New post
                </Link>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left">
                    <thead>
                      <tr className="border-b border-zinc-100 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        <th className="px-5 py-3.5">Title</th>
                        <th className="px-5 py-3.5">Section</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50">
                      {filtered.map((p) => (
                        <tr key={`${p.collection}/${p.slug}`} className="group transition-colors hover:bg-zinc-50/70">
                          <td className="px-5 py-3">
                            <Link href={`/edit/${p.collection}/${p.slug}`} className="block max-w-[320px] truncate text-[13.5px] font-semibold text-zinc-800 transition-colors hover:text-emerald-700">
                              {p.title}
                            </Link>
                            {p.error ? (
                              <p className="mt-0.5 text-xs font-semibold text-amber-600">⚠ Needs repair: {p.error}</p>
                            ) : (
                              p.description && <p className="mt-0.5 max-w-[360px] truncate text-xs text-zinc-400">{p.description}</p>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-1 text-[11px] font-semibold text-zinc-600">
                              {titleOf(p.collection)}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            {p.draft ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Draft
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-xs text-zinc-500">{fmtDate(p.date)}</td>
                          <td className="px-5 py-3 text-right">
                            <Link
                              href={`/edit/${p.collection}/${p.slug}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                              title="Edit"
                            >
                              <Icon path={P.edit} className="h-4 w-4" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filtered.length === 0 && (
                  <p className="px-5 py-14 text-center text-sm text-zinc-400">No posts match your filter.</p>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
