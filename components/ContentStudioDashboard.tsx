"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { updateSiteAction, deleteSiteAction, logoutAction } from "@/lib/actions";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import SiteConnectionWizard from "@/components/SiteConnectionWizard";
import SiteBrandingFields from "@/components/SiteBrandingFields";
import Logo from "@/components/Logo";
import InsightsPanel from "@/components/insights/InsightsPanel";
import { HandWavingIcon } from "@phosphor-icons/react/dist/ssr";

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage?: string | null;
  type: string;
  status: string;
  tags: string | null;
  cardColor: string;
  subCategory: string;
  keywords: string;
  publishedAt: string | null;
  createdAt?: string;
  updatedAt: string;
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
  logoUrl: string | null;
  verified: boolean;
  posts: Post[];
};

type User = { email: string; name: string | null };

type View =
  | "dashboard"
  | "posts"
  | "media"
  | "categories"
  | "tags"
  | "templates"
  | "trash"
  | "settings"
  | "insights";

/* -------------------------------------------------------------------------- */
/*  Content-type vocabulary (single source of truth for labels + color)        */
/* -------------------------------------------------------------------------- */

const TYPES = [
  { id: "blog", label: "Blog", icon: "blog", tone: "emerald" },
  { id: "article", label: "Articles", icon: "article", tone: "sky" },
  { id: "case-study", label: "Case Studies", icon: "case", tone: "violet" },
  { id: "help-center", label: "Help Center", icon: "help", tone: "amber" },
  { id: "resource", label: "Resources", icon: "resource", tone: "zinc" },
] as const;

const TYPE_LABEL: Record<string, string> = Object.fromEntries(
  TYPES.map((t) => [t.id, t.label]),
);
const TYPE_TONE: Record<string, string> = Object.fromEntries(
  TYPES.map((t) => [t.id, t.tone]),
);

const TONE_BADGE: Record<string, string> = {
  emerald: "bg-[#ecfdf3] text-[#167a45] ring-[#167a45]/10",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/10",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/10",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/10",
  zinc: "bg-zinc-100 text-zinc-600 ring-zinc-500/10",
};

const TONE_TILE: Record<string, string> = {
  emerald: "bg-[#ecfdf3] text-[#167a45]",
  sky: "bg-sky-50 text-sky-600",
  violet: "bg-violet-50 text-violet-600",
  amber: "bg-amber-50 text-amber-600",
  zinc: "bg-zinc-100 text-zinc-500",
};

// Static (Tailwind can't see dynamically-built class names).
const TONE_SPARK: Record<string, string> = {
  emerald: "text-emerald-400",
  sky: "text-sky-400",
  violet: "text-violet-400",
  amber: "text-amber-400",
  zinc: "text-zinc-400",
};

/* -------------------------------------------------------------------------- */
/*  Icons — one consistent stroke set (Feather-style, 24px, 1.75 stroke)       */
/* -------------------------------------------------------------------------- */

const ICONS: Record<string, React.ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  posts: (
    <>
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3.5" y1="6" x2="3.51" y2="6" />
      <line x1="3.5" y1="12" x2="3.51" y2="12" />
      <line x1="3.5" y1="18" x2="3.51" y2="18" />
    </>
  ),
  blog: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </>
  ),
  article: (
    <>
      <line x1="17" y1="10" x2="3" y2="10" />
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="21" y1="14" x2="3" y2="14" />
      <line x1="17" y1="18" x2="3" y2="18" />
    </>
  ),
  case: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </>
  ),
  resource: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </>
  ),
  media: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </>
  ),
  categories: (
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  ),
  tags: (
    <>
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </>
  ),
  templates: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="21" x2="9" y2="9" />
    </>
  ),
  trash: (
    <>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </>
  ),
  plus: (
    <>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </>
  ),
  edit: (
    <>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </>
  ),
  more: (
    <>
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
      <circle cx="5" cy="12" r="1" />
    </>
  ),
  external: (
    <>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </>
  ),
  chevronDown: <polyline points="6 9 12 15 18 9" />,
  chevronLeft: <polyline points="15 18 9 12 15 6" />,
  chevronRight: <polyline points="9 18 15 12 9 6" />,
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),
  spark: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />,
  upload: (
    <>
      <path d="M16 16l-4-4-4 4" />
      <line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </>
  ),
  check: <polyline points="20 6 9 17 4 12" />,
  x: (
    <>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </>
  ),
  menu: (
    <>
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </>
  ),
  insights: (
    <>
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </>
  ),
};

function Icon({
  name,
  className = "h-[18px] w-[18px]",
  strokeWidth = 1.75,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name] ?? null}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                              */
/* -------------------------------------------------------------------------- */

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

function fmtDate(date: string | null) {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function fmtTime(date: string | null) {
  if (!date) return "";
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timeAgo(date: string | null) {
  if (!date) return "";
  const t = new Date(date).getTime();
  if (Number.isNaN(t)) return "";
  const diff = Date.now() - t;
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  const mo = Math.round(d / 30);
  return `${mo} mo${mo === 1 ? "" : "s"} ago`;
}

/** Weekly counts over the last `weeks` weeks, for honest sparklines. */
function weeklyCounts(dates: (string | null | undefined)[], weeks = 10): number[] {
  const now = Date.now();
  const wk = 7 * 24 * 3600 * 1000;
  const buckets = new Array(weeks).fill(0);
  for (const d of dates) {
    if (!d) continue;
    const t = new Date(d).getTime();
    if (Number.isNaN(t)) continue;
    const idx = weeks - 1 - Math.floor((now - t) / wk);
    if (idx >= 0 && idx < weeks) buckets[idx] += 1;
  }
  return buckets;
}

function Sparkline({ data, className }: { data: number[]; className?: string }) {
  const w = 100;
  const h = 32;
  const max = Math.max(1, ...data);
  const pts = data
    .map((v, i) => {
      const x = data.length > 1 ? (i / (data.length - 1)) * w : 0;
      const y = h - (v / max) * (h - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points={pts} />
    </svg>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function EmptyView({
  icon,
  title,
  body,
  action,
}: {
  icon: string;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-white px-6 py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-base font-bold text-zinc-800">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-zinc-500">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                   */
/* -------------------------------------------------------------------------- */

export default function ContentStudioDashboard({
  site,
  baseUrl,
  user,
}: {
  site: Site;
  baseUrl: string;
  user: User;
}) {
  const posts = useMemo(() => site.posts ?? [], [site.posts]);

  const [view, setView] = useState<View>("dashboard");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "title">("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [sidebarOpen, setSidebarOpen] = useState(false); // mobile drawer
  const [collapsed, setCollapsed] = useState(false); // desktop rail
  const [menuFor, setMenuFor] = useState<string | null>(null); // row action menu
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const [userMenu, setUserMenu] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const PAGE_SIZE = 7;

  const authorName = user.name || user.email.split("@")[0];

  /* ---- Derived stats (all real) ---- */
  const publishedCount = posts.filter((p) => p.status === "published").length;
  const draftCount = posts.filter((p) => p.status === "draft").length;
  const [now] = useState(() => Date.now());
  const scheduledCount = posts.filter(
    (p) => p.status === "published" && p.publishedAt && new Date(p.publishedAt).getTime() > now,
  ).length;

  const stats = [
    {
      label: "Total posts",
      value: posts.length,
      sub: `${publishedCount} live · ${draftCount} draft`,
      icon: "file",
      tone: "emerald",
      series: weeklyCounts(posts.map((p) => p.createdAt ?? p.updatedAt)),
    },
    {
      label: "Published",
      value: publishedCount,
      sub: posts.length ? `${Math.round((publishedCount / posts.length) * 100)}% of library` : "none yet",
      icon: "check",
      tone: "sky",
      series: weeklyCounts(posts.filter((p) => p.status === "published").map((p) => p.publishedAt)),
    },
    {
      label: "Drafts",
      value: draftCount,
      sub: draftCount ? "in progress" : "all clear",
      icon: "edit",
      tone: "amber",
      series: weeklyCounts(posts.filter((p) => p.status === "draft").map((p) => p.updatedAt)),
    },
    {
      label: "Scheduled",
      value: scheduledCount,
      sub: scheduledCount ? "going live automatically" : "nothing queued",
      icon: "clock",
      tone: "violet",
      series: weeklyCounts(
        posts
          .filter((p) => p.status === "published" && p.publishedAt && new Date(p.publishedAt).getTime() > now)
          .map((p) => p.publishedAt),
      ),
    },
  ] as const;

  /* ---- Tag aggregation (real) ---- */
  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of posts) {
      if (!p.tags) continue;
      for (const raw of p.tags.split(",")) {
        const t = raw.trim();
        if (!t) continue;
        map.set(t, (map.get(t) ?? 0) + 1);
      }
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [posts]);

  /* ---- Filtering + sorting for the table ---- */
  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = posts.filter((p) => {
      if (typeFilter !== "all" && p.type !== typeFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q) {
        return (
          p.title.toLowerCase().includes(q) ||
          (p.excerpt?.toLowerCase().includes(q) ?? false) ||
          (p.tags?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      const at = new Date(a.publishedAt ?? a.updatedAt).getTime();
      const bt = new Date(b.publishedAt ?? b.updatedAt).getTime();
      return sortBy === "oldest" ? at - bt : bt - at;
    });
    return list;
  }, [posts, typeFilter, statusFilter, sortBy, searchQuery]);

  // Reset to page 1 when the filter/sort/view signature changes (adjust state
  // during render — the React-recommended pattern, no effect needed).
  const filterSig = `${view}|${typeFilter}|${statusFilter}|${sortBy}|${searchQuery}`;
  const [prevSig, setPrevSig] = useState(filterSig);
  if (prevSig !== filterSig) {
    setPrevSig(filterSig);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const pageClamped = Math.min(page, totalPages);
  const pagePosts = filteredPosts.slice((pageClamped - 1) * PAGE_SIZE, pageClamped * PAGE_SIZE);

  const recent = useMemo(
    () =>
      [...posts]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5),
    [posts],
  );

  /* ---- Effects ---- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") {
        setMenuFor(null);
        setUserMenu(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!menuFor && !userMenu) return;
    const close = () => {
      setMenuFor(null);
      setMenuPos(null);
      setUserMenu(false);
    };
    window.addEventListener("click", close);
    // The row menu is position:fixed, so close it if the page/table scrolls
    // (capture phase catches scrolling of inner containers too).
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menuFor, userMenu]);

  /* ---- Navigation ---- */
  function go(v: View) {
    setView(v);
    setSidebarOpen(false);
  }
  function goType(id: string) {
    setTypeFilter(id);
    setStatusFilter("all");
    setView("posts");
    setSidebarOpen(false);
  }

  function postLiveUrl(p: Post) {
    if (site.blogBaseUrl) {
      const base = site.blogBaseUrl.replace(/\/+$/, "");
      return `${base}/${p.slug}`;
    }
    return `/sites/${site.publicKey}/blog/${p.slug}`;
  }

  const MAIN_NAV = [
    { id: "dashboard" as View, label: "Dashboard", icon: "dashboard", onClick: () => go("dashboard"), active: view === "dashboard" },
    { id: "posts" as View, label: "All Posts", icon: "posts", count: posts.length, onClick: () => { setTypeFilter("all"); setStatusFilter("all"); go("posts"); }, active: view === "posts" && typeFilter === "all" },
    ...TYPES.map((t) => ({
      id: t.id,
      label: t.label,
      icon: t.icon,
      count: posts.filter((p) => p.type === t.id).length,
      onClick: () => goType(t.id),
      active: view === "posts" && typeFilter === t.id,
    })),
  ];

  const WORKSPACE_NAV = [
    { id: "media" as View, label: "Media Library", icon: "media", onClick: () => go("media"), active: view === "media" },
    { id: "categories" as View, label: "Categories", icon: "categories", onClick: () => go("categories"), active: view === "categories" },
    { id: "tags" as View, label: "Tags", icon: "tags", count: tagCounts.length, onClick: () => go("tags"), active: view === "tags" },
    { id: "templates" as View, label: "Templates", icon: "templates", onClick: () => go("templates"), active: view === "templates" },
    { id: "settings" as View, label: "Settings", icon: "settings", onClick: () => go("settings"), active: view === "settings" },
    { id: "trash" as View, label: "Trash", icon: "trash", onClick: () => go("trash"), active: view === "trash" },
  ];

  /* ---- Sidebar nav row ---- */
  const navRow = ({
    label,
    icon,
    count,
    active,
    onClick,
  }: {
    label: string;
    icon: string;
    count?: number;
    active?: boolean;
    onClick: () => void;
  }) => (
    <button
      key={label}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={cx(
        "group relative flex w-full items-center rounded-lg text-sm font-medium outline-none transition-colors",
        collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2",
        active
          ? "bg-[#ecfdf3] text-[#167a45]"
          : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
      )}
    >
      <Icon name={icon} className={cx("shrink-0", active ? "h-[18px] w-[18px]" : "h-[18px] w-[18px]")} />
      {!collapsed && <span className="flex-1 truncate text-left">{label}</span>}
      {!collapsed && typeof count === "number" && (
        <span
          className={cx(
            "rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
            active ? "bg-[#dcfce7] text-[#167a45]" : "bg-zinc-100 text-zinc-500 group-hover:bg-zinc-200",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );

  const sidebar = (
    <div
      className={cx(
        "flex h-full flex-col border-r border-zinc-200 bg-white transition-[width] duration-200 ease-out",
        collapsed ? "w-[74px]" : "w-64",
      )}
    >
      {/* Brand */}
      <div className={cx("flex h-16 shrink-0 items-center border-b border-zinc-100", collapsed ? "justify-center px-2" : "gap-2.5 px-5")}>
        <Logo size={34} className="shrink-0" />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold tracking-tight text-zinc-900">
              Embed<span className="text-brand">CMS</span>
            </p>
          </div>
        )}
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="hidden rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 lg:block"
            title="Collapse sidebar"
          >
            <Icon name="chevronLeft" className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 lg:hidden"
        >
          <Icon name="x" className="h-4 w-4" />
        </button>
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="mx-auto mt-2 hidden rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 lg:block"
          title="Expand sidebar"
        >
          <Icon name="chevronRight" className="h-4 w-4" />
        </button>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-0.5">{MAIN_NAV.map((n) => navRow(n))}</div>

        {/* Insights — an in-place SPA view (no page navigation). */}
        <button
          type="button"
          onClick={() => go("insights")}
          title={collapsed ? "Insights" : undefined}
          className={cx(
            "group relative mt-0.5 flex w-full items-center rounded-lg text-sm font-medium outline-none transition-colors",
            collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2",
            view === "insights"
              ? "bg-[#ecfdf3] text-[#167a45]"
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
          )}
        >
          <Icon name="insights" className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && <span className="flex-1 truncate text-left">Insights</span>}
          {!collapsed && view !== "insights" && (
            <span className="rounded-md bg-[#ecfdf3] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#167a45]">
              New
            </span>
          )}
        </button>

        {!collapsed && (
          <p className="px-3 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Workspace</p>
        )}
        {collapsed && <div className="my-4 border-t border-zinc-100" />}
        <div className="space-y-0.5">{WORKSPACE_NAV.map((n) => navRow(n))}</div>

        {/* Promo card */}
        {!collapsed && (
          <div className="mt-6 rounded-xl border border-[#d3ead9] bg-[#ecfdf3]/60 p-4">
            <div className="flex items-center gap-2 text-[#167a45]">
              <Icon name="spark" className="h-4 w-4" strokeWidth={2} />
              <p className="text-[13px] font-bold">Write faster</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#14532d]/80">
              Schedule posts ahead and they go live on their own, no cron needed.
            </p>
            <Link
              href={`/dashboard/sites/${site.id}/posts/new`}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#167a45] hover:text-[#14532d]"
            >
              Start a draft <Icon name="chevronRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </nav>

      {/* User */}
      <div className="relative border-t border-zinc-100 p-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setUserMenu((v) => !v);
          }}
          className={cx(
            "flex w-full items-center rounded-lg p-2 text-left outline-none transition-colors hover:bg-zinc-100",
            collapsed ? "justify-center" : "gap-2.5",
          )}
          title={collapsed ? authorName : undefined}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[11px] font-bold text-white">
            {initials(authorName)}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-zinc-900">{authorName}</span>
              <span className="block truncate text-[11px] text-zinc-400">{user.email}</span>
            </span>
          )}
          {!collapsed && <Icon name="chevronDown" className="h-4 w-4 shrink-0 text-zinc-400" />}
        </button>

        {userMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={cx(
              "absolute bottom-full z-30 mb-1 overflow-hidden rounded-xl border border-zinc-200 bg-white p-1 shadow-lg shadow-zinc-900/5",
              collapsed ? "left-2 w-56" : "left-3 right-3",
            )}
          >
            <button
              onClick={() => {
                setUserMenu(false);
                go("settings");
              }}
              className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Icon name="settings" className="h-[18px] w-[18px] shrink-0" />
              Settings
            </button>
            <form action={logoutAction}>
              <ConfirmButton
                title="Log out?"
                message="You'll need to sign in again to get back to Content Studio."
                confirmLabel="Log out"
                tone="default"
                pendingText="Logging out…"
                className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
              >
                <Icon name="logout" className="h-[18px] w-[18px] shrink-0" />
                Log out
              </ConfirmButton>
            </form>
          </div>
        )}
      </div>
    </div>
  );

  /* ------------------------------------------------------------------------ */
  /*  Reusable pieces                                                          */
  /* ------------------------------------------------------------------------ */

  const statusPill = (post: Post) => {
    const isPub = post.status === "published";
    const scheduled = isPub && post.publishedAt && new Date(post.publishedAt).getTime() > now;
    // A published post is only truly "Live" once the site connection is verified;
    // otherwise it's published in EmbedCMS but may not be showing on their site.
    const s = scheduled
      ? { bg: "bg-violet-50", text: "text-violet-700", dot: "bg-violet-500", label: "Scheduled", title: "Scheduled — it will go live automatically on its date." }
      : !isPub
        ? { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500", label: "Draft", title: "Draft — not published yet." }
        : site.verified
          ? { bg: "bg-[#ecfdf3]", text: "text-[#167a45]", dot: "bg-brand", label: "Live", title: "Live on your connected site." }
          : { bg: "bg-sky-50", text: "text-sky-700", dot: "bg-sky-500", label: "Published", title: "Published in EmbedCMS. Connect your site in Settings to confirm it's showing on your website." };
    return (
      <span
        title={s.title}
        className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold", s.bg, s.text)}
      >
        <span className={cx("h-1.5 w-1.5 rounded-full", s.dot)} />
        {s.label}
      </span>
    );
  };

  const thumb = (post: Post) => {
    const tone = TYPE_TONE[post.type] ?? "zinc";
    if (post.coverImage) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.coverImage} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-zinc-200" />
      );
    }
    return (
      <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ring-black/5", TONE_TILE[tone])}>
        <Icon name={TYPES.find((t) => t.id === post.type)?.icon ?? "file"} className="h-[18px] w-[18px]" />
      </span>
    );
  };

  const postsTable = (list: Post[]) => (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm shadow-zinc-900/[0.03]">
      {list.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
            <Icon name="search" className="h-5 w-5" />
          </span>
          <p className="mt-4 text-sm font-semibold text-zinc-700">No posts found</p>
          <p className="mt-1 text-xs text-zinc-400">Try a different filter, or create your first post.</p>
          <Link
            href={`/dashboard/sites/${site.id}/posts/new`}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1c8a4e]"
          >
            <Icon name="plus" className="h-4 w-4" /> New post
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-zinc-100 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="px-5 py-3.5 font-semibold">Title</th>
                <th className="px-5 py-3.5 font-semibold">Category</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Published on</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {list.map((post) => {
                const tone = TYPE_TONE[post.type] ?? "zinc";
                const isPub = post.status === "published";
                return (
                  <tr key={post.id} className="group transition-colors hover:bg-zinc-50/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {thumb(post)}
                        <div className="min-w-0">
                          <Link
                            href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                            className="block max-w-[280px] truncate text-[13.5px] font-semibold text-zinc-800 transition-colors hover:text-[#167a45]"
                          >
                            {post.title || "Untitled"}
                          </Link>
                          {post.excerpt && (
                            <p className="mt-0.5 max-w-[300px] truncate text-xs text-zinc-400">{post.excerpt}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={cx("inline-flex items-center rounded-md px-2 py-1 text-[11px] font-semibold ring-1 ring-inset", TONE_BADGE[tone])}>
                        {TYPE_LABEL[post.type] ?? post.type}
                      </span>
                    </td>
                    <td className="px-5 py-3">{statusPill(post)}</td>
                    <td className="px-5 py-3">
                      {post.publishedAt ? (
                        <div className="text-xs">
                          <p className="font-medium text-zinc-600">{fmtDate(post.publishedAt)}</p>
                          <p className="text-zinc-400">{fmtTime(post.publishedAt)}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-400">Not published</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                          title="Edit post"
                        >
                          <Icon name="edit" className="h-4 w-4" />
                        </Link>
                        <div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (menuFor === post.id) {
                                setMenuFor(null);
                                setMenuPos(null);
                                return;
                              }
                              const r = e.currentTarget.getBoundingClientRect();
                              setMenuPos({
                                top: r.bottom + 6,
                                right: window.innerWidth - r.right,
                              });
                              setMenuFor(post.id);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                            title="More"
                          >
                            <Icon name="more" className="h-4 w-4" />
                          </button>
                          {menuFor === post.id && menuPos && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ position: "fixed", top: menuPos.top, right: menuPos.right }}
                              className="z-50 w-44 overflow-hidden rounded-xl border border-zinc-200 bg-white p-1 shadow-lg shadow-zinc-900/10"
                            >
                              <Link
                                href={`/dashboard/sites/${site.id}/posts/${post.id}`}
                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                              >
                                <Icon name="edit" className="h-4 w-4" /> Edit
                              </Link>
                              {isPub && (
                                <a
                                  href={postLiveUrl(post)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                                >
                                  <Icon name="external" className="h-4 w-4" /> View live
                                </a>
                              )}
                              <div className="my-1 border-t border-zinc-100" />
                              <a
                                href={`/api/sites/${site.id}/export`}
                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                              >
                                <Icon name="upload" className="h-4 w-4" /> Export site
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {list.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-100 px-5 py-3.5 text-xs text-zinc-500 sm:flex-row">
          <p>
            Showing{" "}
            <span className="font-semibold text-zinc-700">
              {(pageClamped - 1) * PAGE_SIZE + 1}–{Math.min(pageClamped * PAGE_SIZE, filteredPosts.length)}
            </span>{" "}
            of <span className="font-semibold text-zinc-700">{filteredPosts.length}</span>
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={pageClamped <= 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - pageClamped) <= 1)
              .map((p, idx, arr) => (
                <React.Fragment key={p}>
                  {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-zinc-300">…</span>}
                  <button
                    onClick={() => setPage(p)}
                    className={cx(
                      "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors",
                      p === pageClamped ? "bg-brand text-white" : "border border-zinc-200 text-zinc-600 hover:bg-zinc-50",
                    )}
                  >
                    {p}
                  </button>
                </React.Fragment>
              ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={pageClamped >= totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="chevronRight" className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const tableControls = () => (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-1 flex-wrap items-center gap-1 overflow-x-auto">
        {[{ id: "all", label: "All" }, ...TYPES.map((t) => ({ id: t.id, label: t.label }))].map((tab) => {
          const active = typeFilter === tab.id;
          const count = tab.id === "all" ? posts.length : posts.filter((p) => p.type === tab.id).length;
          return (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id)}
              className={cx(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                active ? "bg-zinc-900 text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800",
              )}
            >
              {tab.label}
              <span className={cx("rounded px-1 text-[10px] tabular-nums", active ? "bg-white/20" : "bg-zinc-100 text-zinc-500")}>{count}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 outline-none transition-colors hover:bg-zinc-50 focus:border-brand"
        >
          <option value="all">All status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 outline-none transition-colors hover:bg-zinc-50 focus:border-brand"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>
    </div>
  );

  /* ------------------------------------------------------------------------ */
  /*  Render                                                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#fafaf9] font-sans text-zinc-900">
      {/* Desktop sidebar */}
      <aside className="hidden shrink-0 lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-zinc-900/50 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 w-64 shadow-xl">{sidebar}</div>
        </div>
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 lg:hidden"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>

          <div className="relative hidden max-w-md flex-1 sm:block">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value && view !== "posts" && view !== "dashboard") setView("posts");
              }}
              placeholder="Search posts, categories, tags…"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-16 text-sm text-zinc-700 outline-none transition-colors placeholder:text-zinc-400 focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400">
              ⌘K
            </kbd>
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            <span
              className={cx(
                "hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex",
                site.verified ? "bg-[#ecfdf3] text-[#167a45]" : "bg-amber-50 text-amber-700",
              )}
            >
              <span className={cx("h-1.5 w-1.5 rounded-full", site.verified ? "bg-brand" : "bg-amber-500")} />
              {site.verified ? "Connected" : "Not verified"}
            </span>
            <Link
              href={`/dashboard/sites/${site.id}/posts/new`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1c8a4e]"
            >
              <Icon name="plus" className="h-4 w-4" />
              <span className="hidden sm:inline">New Post</span>
            </Link>
          </div>
        </header>

        {/* Scroll area */}
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
            {/* ---------------- DASHBOARD ---------------- */}
            {view === "dashboard" && (
              <div className="fade-in space-y-6">
                <div>
                  <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-zinc-900">
                    Welcome back, {authorName}
                    <HandWavingIcon size={22} weight="duotone" className="text-brand" />
                  </h1>
                  <p className="mt-1 text-sm text-zinc-500">Here&apos;s what&apos;s happening with {site.name} today.</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {stats.map((s) => (
                    <div key={s.label} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm shadow-zinc-900/[0.03]">
                      <div className="flex items-start justify-between">
                        <span className={cx("flex h-10 w-10 items-center justify-center rounded-xl", TONE_TILE[s.tone])}>
                          <Icon name={s.icon} className="h-5 w-5" />
                        </span>
                        <Sparkline data={s.series} className={cx("h-9 w-20", TONE_SPARK[s.tone])} />
                      </div>
                      <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{s.label}</p>
                      <p className="mt-0.5 text-3xl font-bold tracking-tight text-zinc-900 tabular-nums">{s.value}</p>
                      <p className="mt-1 text-xs text-zinc-400">{s.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Main grid: table + rail */}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
                  <div className="space-y-4">
                    {tableControls()}
                    {postsTable(pagePosts)}
                  </div>

                  {/* Right rail */}
                  <div className="space-y-6">
                    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm shadow-zinc-900/[0.03]">
                      <div className="mb-3 flex items-center gap-2">
                        <Icon name="spark" className="h-4 w-4 text-[#167a45]" strokeWidth={2} />
                        <h2 className="text-sm font-bold text-zinc-800">Quick actions</h2>
                      </div>
                      <div className="space-y-1">
                        {[
                          { label: "New blog post", icon: "blog", href: `/dashboard/sites/${site.id}/posts/new` },
                          { label: "Upload media", icon: "media", onClick: () => go("media") },
                          { label: "Manage categories", icon: "categories", onClick: () => go("categories") },
                          { label: "Browse tags", icon: "tags", onClick: () => go("tags") },
                        ].map((qa) => {
                          const inner = (
                            <>
                              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 transition-colors group-hover:bg-[#ecfdf3] group-hover:text-[#167a45]">
                                <Icon name={qa.icon} className="h-[18px] w-[18px]" />
                              </span>
                              <span className="flex-1 text-left text-sm font-medium text-zinc-700">{qa.label}</span>
                              <Icon name="chevronRight" className="h-4 w-4 text-zinc-300 transition-colors group-hover:text-zinc-500" />
                            </>
                          );
                          return qa.href ? (
                            <Link key={qa.label} href={qa.href} className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-zinc-50">
                              {inner}
                            </Link>
                          ) : (
                            <button key={qa.label} onClick={qa.onClick} className="group flex w-full items-center gap-3 rounded-xl p-2 transition-colors hover:bg-zinc-50">
                              {inner}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm shadow-zinc-900/[0.03]">
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-zinc-800">Recent activity</h2>
                        <button onClick={() => { setTypeFilter("all"); setStatusFilter("all"); go("posts"); }} className="text-xs font-semibold text-[#167a45] hover:text-[#14532d]">
                          View all
                        </button>
                      </div>
                      {recent.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-400">No activity yet.</p>
                      ) : (
                        <ol className="space-y-3.5">
                          {recent.map((p) => {
                            const isPub = p.status === "published";
                            return (
                              <li key={p.id} className="flex items-start gap-3">
                                <span className={cx("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", isPub ? "bg-[#ecfdf3] text-[#167a45]" : "bg-amber-50 text-amber-600")}>
                                  <Icon name={isPub ? "check" : "edit"} className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs text-zinc-500">
                                    {isPub ? "Published" : "Draft updated"}
                                  </p>
                                  <Link href={`/dashboard/sites/${site.id}/posts/${p.id}`} className="block truncate text-[13px] font-semibold text-zinc-800 hover:text-[#167a45]">
                                    {p.title || "Untitled"}
                                  </Link>
                                  <p className="mt-0.5 text-[11px] text-zinc-400">{timeAgo(p.updatedAt)}</p>
                                </div>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- ALL POSTS / TYPE ---------------- */}
            {view === "posts" && (
              <div className="fade-in space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-zinc-900">
                      {typeFilter === "all" ? "All posts" : TYPE_LABEL[typeFilter] ?? "Posts"}
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500">
                      {filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"}
                      {statusFilter !== "all" ? ` · ${statusFilter}` : ""}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/sites/${site.id}/posts/new`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1c8a4e]"
                  >
                    <Icon name="plus" className="h-4 w-4" /> New post
                  </Link>
                </div>
                {tableControls()}
                {postsTable(pagePosts)}
              </div>
            )}

            {/* ---------------- CATEGORIES ---------------- */}
            {view === "categories" && (
              <div className="fade-in space-y-5">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900">Categories</h1>
                  <p className="mt-1 text-sm text-zinc-500">Every post belongs to one content type. Pick one to filter the library.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {TYPES.map((t) => {
                    const count = posts.filter((p) => p.type === t.id).length;
                    return (
                      <button
                        key={t.id}
                        onClick={() => goType(t.id)}
                        className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 text-left shadow-sm shadow-zinc-900/[0.03] transition-all hover:-translate-y-0.5 hover:border-[#c8e6d1] hover:shadow-md"
                      >
                        <span className={cx("flex h-12 w-12 items-center justify-center rounded-xl", TONE_TILE[t.tone])}>
                          <Icon name={t.icon} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-zinc-800">{t.label}</p>
                          <p className="text-xs text-zinc-400">{count} {count === 1 ? "post" : "posts"}</p>
                        </div>
                        <Icon name="chevronRight" className="h-4 w-4 text-zinc-300 transition-colors group-hover:text-brand" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ---------------- TAGS ---------------- */}
            {view === "tags" && (
              <div className="fade-in space-y-5">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900">Tags</h1>
                  <p className="mt-1 text-sm text-zinc-500">Tags are pulled from your posts. Select one to search the library.</p>
                </div>
                {tagCounts.length === 0 ? (
                  <EmptyView
                    icon="tags"
                    title="No tags yet"
                    body="Add comma-separated tags in the post editor and they'll show up here with counts."
                    action={
                      <Link href={`/dashboard/sites/${site.id}/posts/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1c8a4e]">
                        <Icon name="plus" className="h-4 w-4" /> New post
                      </Link>
                    }
                  />
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {tagCounts.map(([tag, count]) => (
                      <button
                        key={tag}
                        onClick={() => {
                          setSearchQuery(tag);
                          setTypeFilter("all");
                          setStatusFilter("all");
                          setView("posts");
                        }}
                        className="group inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-600 shadow-sm transition-colors hover:border-[#c8e6d1] hover:bg-[#ecfdf3] hover:text-[#167a45]"
                      >
                        <Icon name="tags" className="h-4 w-4 text-zinc-400 group-hover:text-brand" />
                        {tag}
                        <span className="rounded-full bg-zinc-100 px-1.5 text-[11px] font-semibold text-zinc-500 group-hover:bg-[#dcfce7] group-hover:text-[#167a45]">{count}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ---------------- MEDIA ---------------- */}
            {view === "media" && (
              <div className="fade-in space-y-5">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900">Media Library</h1>
                  <p className="mt-1 text-sm text-zinc-500">Images are uploaded straight from the post editor and stored with your posts.</p>
                </div>
                <EmptyView
                  icon="upload"
                  title="Upload happens in the editor"
                  body="Open a post and use the image button or the cover-image drop zone. Files are hosted for you and inserted as Markdown."
                  action={
                    <Link href={`/dashboard/sites/${site.id}/posts/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1c8a4e]">
                      <Icon name="edit" className="h-4 w-4" /> Open editor
                    </Link>
                  }
                />
              </div>
            )}

            {/* ---------------- TEMPLATES ---------------- */}
            {view === "templates" && (
              <div className="fade-in space-y-5">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900">Templates</h1>
                  <p className="mt-1 text-sm text-zinc-500">Reusable post starters.</p>
                </div>
                <EmptyView
                  icon="templates"
                  title="No templates yet"
                  body="Save any post as a starting point to reuse its structure. For now, duplicate an existing post from the editor."
                  action={
                    <Link href={`/dashboard/sites/${site.id}/posts/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1c8a4e]">
                      <Icon name="plus" className="h-4 w-4" /> Start from blank
                    </Link>
                  }
                />
              </div>
            )}

            {/* ---------------- TRASH ---------------- */}
            {view === "trash" && (
              <div className="fade-in space-y-5">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900">Trash</h1>
                  <p className="mt-1 text-sm text-zinc-500">Deleted posts.</p>
                </div>
                <EmptyView
                  icon="trash"
                  title="Trash is empty"
                  body="Deleting a post removes it right away, so there's nothing to restore here. Export your site first if you want a backup."
                  action={
                    <a href={`/api/sites/${site.id}/export`} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50">
                      <Icon name="upload" className="h-4 w-4" /> Export site
                    </a>
                  }
                />
              </div>
            )}

            {/* ---------------- SETTINGS ---------------- */}
            {view === "settings" && (
              <div className="fade-in mx-auto max-w-3xl space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900">Settings</h1>
                  <p className="mt-1 text-sm text-zinc-500">Connection, domains, and site configuration.</p>
                </div>

                <SiteConnectionWizard siteId={site.id} publicKey={site.publicKey} baseUrl={baseUrl} blogBaseUrl={site.blogBaseUrl} verified={site.verified} />

                <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm shadow-zinc-900/[0.03]">
                  <h2 className="text-base font-bold text-zinc-900">Site configuration</h2>
                  <p className="mt-1 text-sm text-zinc-500">Domains, webhook, logo and accent color. (Your publish URL is set in Connect your site above.)</p>
                  <form action={updateSiteAction} className="mt-5 grid gap-4 sm:grid-cols-2">
                    <input type="hidden" name="siteId" value={site.id} />
                    <label className="block">
                      <span className="label">Name</span>
                      <input name="name" defaultValue={site.name} className="input" />
                    </label>
                    <label className="block">
                      <span className="label">Domain</span>
                      <input name="domain" defaultValue={site.domain ?? ""} placeholder="www.acme.com" className="input" />
                    </label>
                    <label className="block">
                      <span className="label">Blog subdomain <span className="hint">(optional)</span></span>
                      <input name="customDomain" defaultValue={site.customDomain ?? ""} placeholder="blog.yourdomain.com" className="input" />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="label">Webhook URL</span>
                      <input name="webhookUrl" defaultValue={site.webhookUrl ?? ""} placeholder="https://api.yourdomain.com/webhooks/embedcms" className="input" />
                    </label>
                    <SiteBrandingFields defaultLogoUrl={site.logoUrl} defaultColor={site.themeColor} />
                    <div className="flex items-end sm:col-span-2">
                      <SubmitButton pendingText="Saving…">Save settings</SubmitButton>
                    </div>
                  </form>
                  <div className="mt-5 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
                    Public key:{" "}
                    <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-zinc-700">{site.publicKey}</code>
                  </div>
                </section>

                <section className="rounded-2xl border border-red-200 bg-red-50/50 p-6">
                  <h2 className="text-sm font-bold text-red-800">Delete site</h2>
                  <p className="mt-1 text-xs text-red-700">Permanently deletes this site and all its posts. Export first if you want a copy.</p>
                  <form action={deleteSiteAction} className="mt-3">
                    <input type="hidden" name="siteId" value={site.id} />
                    <ConfirmButton message={`Delete "${site.name}" and all its posts? This cannot be undone.`} className="btn btn-danger btn-sm">
                      Delete site
                    </ConfirmButton>
                  </form>
                </section>
              </div>
            )}

            {view === "insights" && (
              <div className="fade-in">
                <div className="mb-6">
                  <h1 className="text-xl font-bold tracking-tight text-zinc-900">Insights</h1>
                  <p className="mt-1 text-sm text-zinc-500">
                    Traffic, rankings and blog performance for {site.name}.
                  </p>
                </div>
                <InsightsPanel siteId={site.id} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
