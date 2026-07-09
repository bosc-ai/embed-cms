"use client";

import React, { useState } from "react";
import Link from "next/link";
import { updateSiteAction, deleteSiteAction } from "@/lib/actions";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import SiteConnectionVerifier from "@/components/SiteConnectionVerifier";

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  type: string;
  status: string;
  tags: string | null;
  cardColor: string;
  subCategory: string;
  keywords: string;
  publishedAt: Date | null;
  updatedAt: Date;
};

type Site = {
  id: string;
  name: string;
  publicKey: string;
  themeColor: string;
  domain: string | null;
  customDomain: string | null;
  blogBaseUrl: string | null;
  webhookUrl: string | null;
  verified: boolean;
  posts: Post[];
};

type User = {
  email: string;
  name: string | null;
};

const CATEGORIES_MOCK: Record<string, string> = {
  blog: "Whatsapp Business API",
  article: "Whatsapp API",
  "case-study": "Case study",
  resource: "Templates",
  "help-center": "Getting started",
};

export default function ContentStudioDashboard({
  site,
  baseUrl,
  user,
}: {
  site: Site;
  baseUrl: string;
  user: User;
}) {
  const [activeMenu, setActiveMenu] = useState<"posts" | "drafts" | "media" | "settings">("posts");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const posts = site.posts || [];
  const publishedCount = posts.filter((p) => p.status === "published").length;
  const draftCount = posts.filter((p) => p.status === "draft").length;

  const filteredPosts = posts.filter((post) => {
    if (activeMenu === "drafts" && post.status !== "draft") return false;
    if (activeTab !== "all" && post.type !== activeTab) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        post.title.toLowerCase().includes(q) ||
        (post.excerpt && post.excerpt.toLowerCase().includes(q)) ||
        (post.tags && post.tags.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const getTabCount = (tab: string) => {
    if (tab === "all") return posts.length;
    return posts.filter((p) => p.type === tab).length;
  };

  const fmtDate = (date: Date | null) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const sidebarContent = (
    <div className="h-full bg-[#0F172A] text-slate-300 flex flex-col justify-between border-r border-slate-800">
      <div>
        {/* Brand Logo Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded bg-emerald-500 flex items-center justify-center text-white font-extrabold text-sm">
              E
            </div>
            <span className="font-bold text-slate-100 text-base tracking-tight">Content Studio</span>
          </div>
          {/* Close button on mobile */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition outline-none"
          >
            ✕
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="p-4 space-y-1">
          <button
            onClick={() => { setActiveMenu("posts"); setActiveTab("all"); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold transition outline-none ${
              activeMenu === "posts"
                ? "bg-slate-800 text-emerald-400"
                : "hover:bg-slate-800/50 text-slate-400 hover:text-slate-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span>📄</span>
              <span>Posts</span>
            </div>
            <span className="bg-[#1E293B] text-slate-400 text-xs px-2 py-0.5 rounded-full font-bold">
              {posts.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveMenu("drafts"); setActiveTab("all"); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold transition outline-none ${
              activeMenu === "drafts"
                ? "bg-slate-800 text-emerald-400"
                : "hover:bg-slate-800/50 text-slate-400 hover:text-slate-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span>✏️</span>
              <span>Drafts</span>
            </div>
            <span className="bg-[#1E293B] text-slate-400 text-xs px-2 py-0.5 rounded-full font-bold">
              {draftCount}
            </span>
          </button>

          <button
            onClick={() => { setActiveMenu("media"); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold transition outline-none ${
              activeMenu === "media"
                ? "bg-slate-800 text-emerald-400"
                : "hover:bg-slate-800/50 text-slate-400 hover:text-slate-200"
            }`}
          >
            <span>🖼️</span>
            <span>Media</span>
          </button>

          <button
            onClick={() => { setActiveMenu("settings"); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold transition outline-none ${
              activeMenu === "settings"
                ? "bg-slate-800 text-emerald-400"
                : "hover:bg-slate-800/50 text-slate-400 hover:text-slate-200"
            }`}
          >
            <span>⚙️</span>
            <span>Settings</span>
          </button>
        </nav>
      </div>

      {/* Profile Footer */}
      <div className="p-4 border-t border-slate-800 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-200 truncate">{user.name || "sagar"}</p>
          <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
        </div>
        <Link
          href="/logout"
          className="text-xs font-semibold text-slate-400 hover:text-slate-200 p-1.5 hover:bg-slate-800 rounded transition shrink-0"
          title="Log out"
        >
          ↪
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F8FAFC] font-sans">
      
      {/* 1. DESKTOP SIDEBAR (Visible on lg screens) */}
      <aside className="hidden lg:block w-64 shrink-0 h-full">
        {sidebarContent}
      </aside>

      {/* 2. MOBILE DRAWER SIDEBAR (Toggled via menu button) */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Dark Backdrop */}
          <div 
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-200"
          />
          {/* Sidebar Panel Drawer */}
          <div className="relative w-64 max-w-xs h-full bg-[#0F172A] transform transition-transform duration-200 ease-out z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* 3. MAIN WORKSPACE AREA */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 border-b border-zinc-200 bg-white px-4 sm:px-8 flex items-center justify-between shrink-0">
          
          {/* Left panel: Hamburger menu button + Search bar */}
          <div className="flex items-center gap-3 w-full max-w-sm">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-100 rounded-lg transition outline-none"
              title="Open menu"
            >
              ☰
            </button>
            <div className="relative flex-1">
              <span className="absolute left-3 top-2.5 text-zinc-400 text-sm">🔍</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search posts..."
                className="w-full text-xs pl-9 pr-4 py-2 border border-zinc-200 rounded-lg outline-none bg-zinc-50 focus:bg-white focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* Right panel: Status indicator + New post trigger */}
          <div className="flex items-center gap-3">
            <span className={`hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
              site.verified
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}>
              {site.verified ? "🟢 Connected" : "⚪ Unverified"}
            </span>

            <Link
              href={`/dashboard/sites/${site.id}/posts/new`}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5"
            >
              <span>+</span> <span className="hidden sm:inline">New post</span><span className="sm:hidden">Post</span>
            </Link>
          </div>
        </header>

        {/* Workspace scrollable viewport */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          
          {/* Posts list panel */}
          {activeMenu === "posts" && (
            <>
              {/* Statistics Grid: fully responsive */}
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {/* Total posts */}
                <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-sm flex items-center justify-between relative overflow-hidden">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Total posts</p>
                    <p className="text-3xl font-extrabold text-zinc-800">{posts.length}</p>
                    <p className="text-[10px] text-red-500 font-semibold flex items-center gap-0.5">
                      ▼ 100% <span className="text-zinc-400 font-normal">vs last month</span>
                    </p>
                  </div>
                  <svg className="w-16 h-10 text-emerald-500 flex-shrink-0" viewBox="0 0 100 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M0,35 Q20,38 40,30 T80,10 T100,5" />
                  </svg>
                </div>

                {/* Published posts */}
                <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-sm flex items-center justify-between relative overflow-hidden">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Published</p>
                    <p className="text-3xl font-extrabold text-zinc-800">{publishedCount}</p>
                    <p className="text-[10px] text-red-500 font-semibold flex items-center gap-0.5">
                      ▼ 100% <span className="text-zinc-400 font-normal">vs last month</span>
                    </p>
                  </div>
                  <svg className="w-16 h-10 text-blue-500 flex-shrink-0" viewBox="0 0 100 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M0,38 Q20,38 40,35 T80,25 T100,10" />
                  </svg>
                </div>

                {/* Draft posts */}
                <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-sm flex items-center justify-between relative overflow-hidden">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">Drafts</p>
                    <p className="text-3xl font-extrabold text-zinc-800">{draftCount}</p>
                    <p className="text-[10px] text-red-500 font-semibold flex items-center gap-0.5">
                      ▼ 100% <span className="text-zinc-400 font-normal">vs last month</span>
                    </p>
                  </div>
                  <svg className="w-16 h-10 text-amber-500 flex-shrink-0" viewBox="0 0 100 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M0,35 Q20,32 40,38 T80,30 T100,20" />
                  </svg>
                </div>

                {/* This Month */}
                <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-sm flex items-center justify-between relative overflow-hidden">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">This month</p>
                    <p className="text-3xl font-extrabold text-zinc-800">0</p>
                    <p className="text-[10px] text-red-500 font-semibold flex items-center gap-0.5">
                      ▼ 100% <span className="text-zinc-400 font-normal">vs last month</span>
                    </p>
                  </div>
                  <svg className="w-16 h-10 text-purple-500 flex-shrink-0" viewBox="0 0 100 40" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M0,35 Q20,35 40,30 T80,20 T100,32" />
                  </svg>
                </div>
              </div>

              {/* Filter Tabs scrollbar row */}
              <div className="flex border-b border-zinc-200 gap-1 mt-4 overflow-x-auto scrollbar-none">
                {[
                  { id: "all", label: "All" },
                  { id: "blog", label: "Blog" },
                  { id: "article", label: "Articles" },
                  { id: "case-study", label: "Case Studies" },
                  { id: "help-center", label: "Help Center" },
                  { id: "resource", label: "Resources" },
                ].map((tab) => {
                  const count = getTabCount(tab.id);
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition outline-none shrink-0 ${
                        isSelected
                          ? "border-emerald-600 text-zinc-800"
                          : "border-transparent text-zinc-400 hover:text-zinc-600"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        isSelected ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Table wrapper scrollable for responsive sizing */}
              <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto w-full">
                  {filteredPosts.length === 0 ? (
                    <div className="p-16 text-center">
                      <p className="text-sm text-zinc-400">No posts found matching the filter.</p>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs min-w-[640px]">
                      <thead>
                        <tr className="bg-zinc-50 text-zinc-400 uppercase tracking-wider text-[10px] border-b border-zinc-100 font-bold">
                          <th className="px-6 py-4">Post</th>
                          <th className="px-6 py-4">Category</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4">Updated</th>
                          <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {filteredPosts.map((post) => {
                          const catLabel = CATEGORIES_MOCK[post.type] || post.type;
                          const isPub = post.status === "published";
                          return (
                            <tr key={post.id} className="hover:bg-zinc-50/80 transition">
                              <td className="px-6 py-4">
                                <Link
                                  href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                                  className="font-bold text-zinc-800 text-[13px] hover:text-emerald-600 block transition"
                                >
                                  {post.title}
                                </Link>
                                <div className="text-[10px] text-zinc-400 mt-1 flex items-center gap-1.5">
                                  <span className="capitalize">{post.type}</span>
                                  <span>•</span>
                                  <span>{fmtDate(post.publishedAt) || "Recently"}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  post.type === "blog"
                                    ? "bg-green-50 text-green-700"
                                    : post.type === "article"
                                    ? "bg-blue-50 text-blue-700"
                                    : post.type === "case-study"
                                    ? "bg-purple-50 text-purple-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}>
                                  {catLabel}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  isPub ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                                }`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${isPub ? "bg-emerald-600" : "bg-amber-500"}`} />
                                  {isPub ? "Published" : "Draft"}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-zinc-500 font-medium">
                                {fmtDate(post.updatedAt)}
                              </td>
                              <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                                {isPub && (
                                  <a
                                    href={
                                      site.blogBaseUrl
                                        ? (site.blogBaseUrl.endsWith("/") ? `${site.blogBaseUrl}${post.slug}` : `${site.blogBaseUrl}/${post.slug}`)
                                        : `/sites/${site.publicKey}/blog/${post.slug}`
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-emerald-600 hover:text-emerald-700 font-semibold"
                                  >
                                    Preview ↗
                                  </a>
                                )}
                                <Link
                                  href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                                  className="text-zinc-400 hover:text-zinc-600 font-bold"
                                >
                                  Edit
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Drafts tab panel */}
          {activeMenu === "drafts" && (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm">
              <h2 className="font-bold text-zinc-800 text-base mb-4">Draft Posts ({draftCount})</h2>
              {filteredPosts.length === 0 ? (
                <p className="text-zinc-500 text-xs">No draft posts currently.</p>
              ) : (
                <div className="grid gap-3">
                  {filteredPosts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                      className="border border-zinc-150 p-4 rounded-xl hover:border-emerald-500 transition flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-zinc-700 text-sm">{post.title}</p>
                        <p className="text-zinc-400 text-[10px] mt-0.5">Updated: {fmtDate(post.updatedAt)}</p>
                      </div>
                      <span className="text-zinc-400 text-xs font-semibold">Edit &rarr;</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Media studio panel */}
          {activeMenu === "media" && (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 shadow-sm text-center">
              <span className="text-3xl block mb-2">📁</span>
              <h2 className="font-bold text-zinc-800 text-base mb-1">Media Studio</h2>
              <p className="text-zinc-500 text-xs mb-4">
                Drag and drop files to insert them into your posts. Every post stores its files natively.
              </p>
              <div className="border border-dashed border-zinc-200 rounded-xl p-8 sm:p-12 bg-zinc-50 hover:bg-zinc-100/50 cursor-pointer transition">
                <span className="text-xs font-semibold text-zinc-600 block">Drop images or files here</span>
                <span className="text-[10px] text-zinc-400 mt-1 block">Supports JPG, PNG, WebP up to 10MB</span>
              </div>
            </div>
          )}

          {/* Settings panel */}
          {activeMenu === "settings" && (
            <div className="space-y-6">
              <SiteConnectionVerifier
                siteId={site.id}
                publicKey={site.publicKey}
                baseUrl={baseUrl}
                domain={site.domain}
              />

              <section className="card card-pad">
                <h2 className="font-bold text-zinc-900 text-base mb-1">Site configuration</h2>
                <p className="text-xs text-zinc-500 mb-4">
                  Update domains, Accent color, Webhooks and API endpoints.
                </p>
                <form action={updateSiteAction} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="siteId" value={site.id} />
                  <label>
                    <span className="label">Name</span>
                    <input name="name" defaultValue={site.name} className="input text-xs" />
                  </label>
                  <label>
                    <span className="label">Domain</span>
                    <input
                      name="domain"
                      defaultValue={site.domain ?? ""}
                      placeholder="www.acme.com"
                      className="input text-xs"
                    />
                  </label>
                  <label>
                    <span className="label">Blog subdomain (Option A)</span>
                    <input
                      name="customDomain"
                      defaultValue={site.customDomain ?? ""}
                      placeholder="blog.yourdomain.com"
                      className="input text-xs"
                    />
                  </label>
                  <label>
                    <span className="label">Public blog URL (Canonical)</span>
                    <input
                      name="blogBaseUrl"
                      defaultValue={site.blogBaseUrl ?? ""}
                      placeholder="https://yourdomain.com/blog"
                      className="input text-xs"
                    />
                  </label>
                  <label>
                    <span className="label">Webhook URL</span>
                    <input
                      name="webhookUrl"
                      defaultValue={site.webhookUrl ?? ""}
                      placeholder="https://api.yourdomain.com/webhooks/embedcms"
                      className="input text-xs"
                    />
                  </label>
                  <label>
                    <span className="label">Accent color</span>
                    <input
                      type="color"
                      name="themeColor"
                      defaultValue={site.themeColor}
                      className="h-10 w-20 cursor-pointer rounded-lg border border-[var(--border)]"
                    />
                  </label>
                  <div className="flex items-end">
                    <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
                  </div>
                </form>

                <div className="mt-6 border-t border-[var(--border)] pt-4 text-xs text-zinc-500">
                  Public key:{" "}
                  <code className="rounded bg-zinc-150 px-1.5 py-0.5 text-zinc-700 font-mono">
                    {site.publicKey}
                  </code>
                </div>
              </section>

              <section className="rounded-2xl border border-red-200 bg-red-50/50 p-6">
                <h2 className="font-bold text-red-800 text-sm">Delete site</h2>
                <p className="mt-1 text-xs text-red-700">
                  Permanently deletes this site and all its posts. Export first if you want a copy.
                </p>
                <form action={deleteSiteAction} className="mt-3">
                  <input type="hidden" name="siteId" value={site.id} />
                  <ConfirmButton
                    message={`Delete "${site.name}" and all its posts? This cannot be undone.`}
                    className="btn btn-danger py-1.5 px-3 text-xs"
                  >
                    Delete site
                  </ConfirmButton>
                </form>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
