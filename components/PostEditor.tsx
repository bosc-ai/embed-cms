"use client";

import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { marked } from "marked";
import { savePostAction, deletePostAction } from "@/lib/actions";
import { parseFaqs, type FaqEntry } from "@/lib/content";
import type { FormState } from "@/lib/types";
import ConfirmButton from "./ConfirmButton";
import { useConfirm } from "@/components/confirm/ConfirmProvider";
import {
  CheckCircleIcon,
  XCircleIcon,
  XIcon,
} from "@phosphor-icons/react/dist/ssr";

/* -------------------------------------------------------------------------- */
/*  Types                                                                      */
/* -------------------------------------------------------------------------- */

type PostData = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  content: string;
  type: string;
  status: string;
  tags: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  publishedAt: string | null;
  cardColor?: string;
  subCategory?: string;
  keywords?: string;
  faqs?: string;
};

const TYPES = [
  { value: "blog", label: "Blog" },
  { value: "article", label: "Article" },
  { value: "case-study", label: "Case Study" },
  { value: "help-center", label: "Help Center" },
  { value: "resource", label: "Resource" },
];

/* -------------------------------------------------------------------------- */
/*  Icons                                                                      */
/* -------------------------------------------------------------------------- */

const ICONS: Record<string, ReactNode> = {
  arrowLeft: (
    <>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </>
  ),
  check: <polyline points="20 6 9 17 4 12" />,
  cloud: <path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />,
  eye: (
    <>
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  code: (
    <>
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </>
  ),
  chevronDown: <polyline points="6 9 12 15 18 9" />,
  chevronRight: <polyline points="9 18 15 12 9 6" />,
  trash: (
    <>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  listBullet: (
    <>
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </>
  ),
  listOrdered: (
    <>
      <line x1="10" y1="6" x2="21" y2="6" />
      <line x1="10" y1="12" x2="21" y2="12" />
      <line x1="10" y1="18" x2="21" y2="18" />
      <path d="M4 6h1v4" />
      <path d="M4 10h2" />
      <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
    </>
  ),
  quote: <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2-2-2H4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2h4M17 21c3 0 7-1 7-8V5c0-1.25-.757-2-2-2h-4c-1.25 0-2 .75-2 2v6c0 1.25.75 2 2 2h4" />,
  table: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="3" y1="15" x2="21" y2="15" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </>
  ),
  minus: <line x1="5" y1="12" x2="19" y2="12" />,
  upload: (
    <>
      <path d="M16 16l-4-4-4 4" />
      <line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </>
  ),
  x: (
    <>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </>
  ),
  plus: (
    <>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </>
  ),
  spark: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />,
  target: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  maximize: (
    <>
      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
      <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
      <path d="M3 16v3a2 2 0 0 0 2 2h3" />
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
    </>
  ),
  panel: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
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
/*  Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

function toLocalInput(iso: string | null): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const dt = new Date(iso);
  if (isNaN(dt.getTime())) return "";
  return dt.toISOString().slice(0, 10);
}

function clientSlugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

// Rough English syllable estimate — good enough for a reading-ease heuristic.
function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").match(/[aeiouy]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                   */
/* -------------------------------------------------------------------------- */

export default function PostEditor({
  siteId,
  post,
  liveBaseUrl,
  hostedUrl,
}: {
  siteId: string;
  post?: PostData;
  liveBaseUrl?: string;
  hostedUrl?: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(savePostAction, {});
  const editorFormId = "editor-main-form";
  const confirm = useConfirm();
  const router = useRouter();
  // Set true right before we re-submit a form we already confirmed, so the
  // submit handler lets it through instead of re-opening the modal.
  const bypassConfirm = useRef(false);
  // Drives the publish progress toast.
  const [lastIntent, setLastIntent] = useState<"save" | "publish" | "unpublish">("save");
  const [toastDismissed, setToastDismissed] = useState(false);

  /* ---- Field state ---- */
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(post));
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [metaTitle, setMetaTitle] = useState(post?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(post?.metaDescription ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [cover, setCover] = useState(post?.coverImage ?? "");
  const [publishDate, setPublishDate] = useState(toLocalInput(post?.publishedAt ?? null));
  const [postType, setPostType] = useState(post?.type ?? "blog");
  const [tags, setTags] = useState(post?.tags ?? "");
  const [cardColor, setCardColor] = useState(post?.cardColor ?? "green");
  const [subCategory, setSubCategory] = useState(post?.subCategory ?? "Tutorial");
  const [keywords, setKeywords] = useState(post?.keywords ?? "");
  const [author, setAuthor] = useState("");
  const [faqs, setFaqs] = useState<FaqEntry[]>(parseFaqs(post?.faqs ?? null));
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));

  /* ---- UI state ---- */
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [activeView, setActiveView] = useState<"edit" | "preview" | "split">("edit");
  const [panel, setPanel] = useState<"post" | "seo">("post");
  const [focusMode, setFocusMode] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [headingSearch, setHeadingSearch] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(post?.publishedAt ?? null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const contentImgRef = useRef<HTMLInputElement>(null);

  const isPublished = post?.status === "published";
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readingTime = Math.max(1, Math.round(words / 200));
  const displaySlug = slugEdited ? slug : clientSlugify(title);

  const completedFaqs = useMemo(
    () => faqs.map((f) => ({ q: f.q.trim(), a: f.a.trim() })).filter((f) => f.q && f.a),
    [faqs],
  );

  const currentSnapshot = {
    title,
    slug: displaySlug,
    excerpt,
    metaTitle,
    metaDescription,
    content,
    cover,
    publishDate,
    postType,
    tags,
    cardColor,
    subCategory,
    keywords,
    faqs: JSON.stringify(completedFaqs),
  };
  const [savedSnapshot, setSavedSnapshot] = useState(() => currentSnapshot);
  const isDirty = Boolean(state.error) || JSON.stringify(currentSnapshot) !== JSON.stringify(savedSnapshot);

  const previewHtml = marked.parse(content || "*Start writing in Markdown to preview your post.*", {
    async: false,
  }) as string;
  const previewLiveUrl = liveBaseUrl
    ? `${liveBaseUrl.replace(/\/+$/, "")}/${displaySlug || "untitled"}`
    : `/${displaySlug || "untitled"}`;
  // The EmbedCMS-hosted URL always renders a published post, regardless of
  // whether the customer's own site has been connected yet.
  const hostedPostUrl = hostedUrl
    ? `${hostedUrl.replace(/\/+$/, "")}/${displaySlug || "untitled"}`
    : "";

  /* ---- Outline derived from markdown headings ---- */
  const outline = useMemo(() => {
    const lines = content.split("\n");
    const items: { level: number; text: string; line: number }[] = [];
    let fence = false;
    lines.forEach((ln, i) => {
      if (/^\s*```/.test(ln)) {
        fence = !fence;
        return;
      }
      if (fence) return;
      const m = /^(#{1,6})\s+(.*\S)\s*$/.exec(ln);
      if (m) items.push({ level: m[1].length, text: m[2], line: i });
    });
    return items;
  }, [content]);

  const filteredOutline = useMemo(() => {
    const q = headingSearch.trim().toLowerCase();
    if (!q) return outline;
    return outline.filter((o) => o.text.toLowerCase().includes(q));
  }, [outline, headingSearch]);

  /* ---- SEO score (honest, computed) ---- */
  const seo = useMemo(() => {
    const desc = (metaDescription || excerpt).trim();
    const checks = [
      { ok: title.trim().length >= 15 && title.trim().length <= 65, label: "Title is 15–65 characters" },
      { ok: desc.length >= 50 && desc.length <= 160, label: "Meta description is 50–160 characters" },
      { ok: Boolean(cover), label: "Cover image is set" },
      { ok: words >= 300, label: "At least 300 words" },
      { ok: Boolean(tags.trim()), label: "Has at least one tag" },
      { ok: Boolean(keywords.trim()), label: "Focus keywords defined" },
    ];
    const score = checks.filter((c) => c.ok).length;
    const rating = score >= 5 ? "Good" : score >= 3 ? "Fair" : "Poor";
    const tone = score >= 5 ? "emerald" : score >= 3 ? "amber" : "red";
    return { checks, score, total: checks.length, rating, tone };
  }, [title, metaDescription, excerpt, cover, words, tags, keywords]);

  /* ---- Readability (Flesch reading ease, computed from prose) ---- */
  const readability = useMemo(() => {
    // Strip markdown so we measure prose, not syntax.
    const text = content
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`[^`]*`/g, " ")
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[#>*_~|]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) return null;
    const wordList = text.split(/\s+/).filter(Boolean);
    const nWords = wordList.length;
    if (nWords < 20) return null; // too little text to be meaningful
    const sentences = Math.max(1, (text.match(/[.!?]+(?=\s|$)/g) || []).length);
    const syllables = wordList.reduce((sum, w) => sum + countSyllables(w), 0);
    const wps = nWords / sentences;
    const flesch = Math.max(0, Math.min(100, 206.835 - 1.015 * wps - 84.6 * (syllables / nWords)));
    const band =
      flesch >= 70
        ? { label: "Easy to read", tone: "emerald" as const }
        : flesch >= 50
          ? { label: "Fairly readable", tone: "amber" as const }
          : { label: "Dense — consider shorter sentences", tone: "red" as const };
    return { flesch: Math.round(flesch), wps: Math.round(wps * 10) / 10, ...band };
  }, [content]);

  /* ---- Effects ---- */
  useEffect(() => {
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  // Auto-dismiss the success toast after a few seconds (errors stay until closed).
  useEffect(() => {
    if (state.ok && !pending) {
      const t = setTimeout(() => setToastDismissed(true), 6000);
      return () => clearTimeout(t);
    }
  }, [state, pending]);

  /* ---- Submit / navigation guards ---- */
  // In-app navigation guard for the "All posts" link. Uses the styled modal;
  // the browser's own beforeunload dialog still covers real tab close/refresh.
  function guardedLeave(e: ReactMouseEvent<HTMLAnchorElement>) {
    if (!isDirty) return;
    e.preventDefault();
    const href = e.currentTarget.getAttribute("href") || `/dashboard/sites/${siteId}`;
    confirm({
      title: "Leave without saving?",
      message: "You have unsaved changes that will be lost if you leave now.",
      confirmLabel: "Leave",
      cancelLabel: "Keep editing",
      tone: "danger",
    }).then((ok) => {
      if (ok) router.push(href);
    });
  }

  function handleEditorSubmit(event: FormEvent<HTMLFormElement>) {
    // Second pass: we already confirmed — let the action run.
    if (bypassConfirm.current) {
      bypassConfirm.current = false;
      setSavedSnapshot(currentSnapshot);
      setLastSavedAt(new Date().toISOString());
      return;
    }

    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = submitter?.value;

    const opts =
      intent === "publish"
        ? publishDate > todayStr
          ? { title: "Schedule post?", message: `This post will go live on ${publishDate || "the selected date"}.`, confirmLabel: "Schedule" }
          : isPublished
            ? { title: "Update live post?", message: "Your changes will replace the version that's currently live.", confirmLabel: "Update" }
            : { title: "Publish post?", message: "This makes the post live on your connected site.", confirmLabel: "Publish" }
        : intent === "unpublish"
          ? { title: "Unpublish post?", message: "This hides the post from your site until you publish it again.", confirmLabel: "Unpublish" }
          : { title: "Save draft?", message: "Save these changes as a draft.", confirmLabel: "Save draft" };

    confirm({
      ...opts,
      tone: intent === "unpublish" ? "danger" : "default",
    }).then((ok) => {
      if (ok) {
        setLastIntent(
          intent === "publish" ? "publish" : intent === "unpublish" ? "unpublish" : "save"
        );
        setToastDismissed(false);
        bypassConfirm.current = true;
        form.requestSubmit(submitter ?? undefined);
      }
    });
  }

  /* ---- Markdown toolbar ---- */
  function surround(before: string, after = before, placeholder = "text") {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = start + before.length;
      ta.selectionEnd = start + before.length + selected.length;
    });
  }

  function prefixLine(prefix: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    const next = content.slice(0, lineStart) + prefix + content.slice(lineStart);
    setContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + prefix.length;
    });
  }

  function insert(text: string) {
    const ta = textareaRef.current;
    if (!ta) {
      setContent((c) => c + text);
      return;
    }
    const start = ta.selectionStart;
    const next = content.slice(0, start) + text + content.slice(start);
    setContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + text.length;
    });
  }

  function setHeadingLevel(level: number) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const lineStart = content.lastIndexOf("\n", start - 1) + 1;
    let lineEnd = content.indexOf("\n", start);
    if (lineEnd === -1) lineEnd = content.length;
    const line = content.slice(lineStart, lineEnd).replace(/^#{1,6}\s+/, "");
    const prefix = level > 0 ? "#".repeat(level) + " " : "";
    const next = content.slice(0, lineStart) + prefix + line + content.slice(lineEnd);
    setContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = lineStart + prefix.length + line.length;
    });
  }

  function goToHeading(lineIndex: number) {
    if (activeView === "preview") setActiveView("edit");
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      const lines = content.split("\n");
      let offset = 0;
      for (let i = 0; i < lineIndex; i++) offset += lines[i].length + 1;
      ta.focus();
      ta.setSelectionRange(offset, offset + (lines[lineIndex]?.length ?? 0));
      const lineHeight = 22;
      ta.scrollTop = Math.max(0, (lineIndex - 3) * lineHeight);
    });
  }

  /* ---- Uploads ---- */
  async function uploadFile(file: File): Promise<string> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data.url as string;
  }

  async function uploadAndInsert(file: File) {
    setUploadError("");
    setUploading(true);
    try {
      const url = await uploadFile(file);
      insert(`\n![${file.name}](${url})\n`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onContentImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) await uploadAndInsert(file);
  }

  async function onCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError("");
    try {
      const url = await uploadFile(file);
      setCover(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  /* ---- FAQ ---- */
  const addFaq = () => setFaqs((c) => [...c, { q: "", a: "" }]);
  const removeFaq = async (i: number) => {
    const ok = await confirm({
      title: "Remove FAQ?",
      message: "This removes the question and its answer from the post.",
      confirmLabel: "Remove",
    });
    if (!ok) return;
    setFaqs((c) => c.filter((_, idx) => idx !== i));
  };
  const updateFaq = (i: number, key: "q" | "a", val: string) =>
    setFaqs((c) => c.map((f, idx) => (idx === i ? { ...f, [key]: val } : f)));

  /* ---- Derived button model ---- */
  // Publish is always one click away. A future publish date schedules the post.
  const isFutureDate = Boolean(publishDate) && publishDate > todayStr;
  const primaryLabel = pending ? "Publishing…" : isFutureDate ? "Schedule" : isPublished ? "Update" : "Publish";
  const statusLabel = isPublished ? (isFutureDate ? "Scheduled" : "Published") : "Draft";
  const saveLabel = isDirty ? "Unsaved changes" : lastSavedAt ? `Saved ${timeAgo(lastSavedAt)}` : "All changes saved";

  /* ---- Shared class fragments ---- */
  const tbBtn =
    "flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-50";
  const fieldLabel = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-zinc-400";
  const fieldInput =
    "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 outline-none transition-colors placeholder:text-zinc-400 focus:border-brand focus:ring-2 focus:ring-brand/15";

  /* ------------------------------------------------------------------------ */
  /*  Right panel (Post / SEO)                                                 */
  /* ------------------------------------------------------------------------ */

  const settingsPanel = (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex rounded-lg bg-zinc-100 p-1 text-sm font-semibold">
        {(["post", "seo"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setPanel(t)}
            className={cx(
              "flex-1 rounded-md py-1.5 capitalize transition-colors",
              panel === t ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800",
            )}
          >
            {t === "seo" ? "SEO" : "Post"}
          </button>
        ))}
      </div>

      {panel === "post" && (
        <div className="space-y-6">
          {/* Featured image */}
          <div>
            <h4 className={fieldLabel}>Featured image</h4>
            {cover ? (
              <div className="group relative overflow-hidden rounded-xl border border-zinc-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt="Cover" className="h-36 w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex justify-between gap-2 bg-gradient-to-t from-black/60 to-transparent p-2">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-zinc-800 transition hover:bg-white"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await confirm({
                        title: "Remove cover image?",
                        message: "You can add a different cover image afterwards.",
                        confirmLabel: "Remove",
                      });
                      if (ok) setCover("");
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-white/90 text-zinc-700 transition hover:bg-white"
                  >
                    <Icon name="trash" className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input form={editorFormId} type="hidden" name="coverImage" value={cover} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50/60 px-4 py-6 text-center transition-colors hover:border-[#9ad3af] hover:bg-[#ecfdf3]/50"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-zinc-400 shadow-sm">
                  <Icon name="upload" className="h-[18px] w-[18px]" />
                </span>
                <span className="mt-1 text-xs font-semibold text-zinc-600">Upload cover image</span>
                <span className="text-[11px] text-zinc-400">JPEG, PNG, WebP — max 5MB</span>
              </button>
            )}
            <input ref={coverInputRef} type="file" accept="image/*" hidden onChange={onCoverUpload} />
            {uploadError && (
              <p className="mt-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-600">
                {uploadError}
              </p>
            )}
          </div>

          {/* Category */}
          <div>
            <h4 className={fieldLabel}>Category</h4>
            <select
              form={editorFormId}
              name="type"
              value={postType}
              onChange={(e) => setPostType(e.target.value)}
              className={fieldInput}
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <h4 className={fieldLabel}>Tags</h4>
            {tags.trim() && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {tags
                  .split(",")
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((t, i) => (
                    <span key={`${t}-${i}`} className="inline-flex items-center rounded-md bg-[#ecfdf3] px-2 py-0.5 text-[11px] font-semibold text-[#167a45]">
                      {t}
                    </span>
                  ))}
              </div>
            )}
            <input
              form={editorFormId}
              name="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="comma, separated, tags"
              className={fieldInput}
            />
          </div>

          {/* Author (display only) */}
          <div>
            <h4 className={fieldLabel}>Author</h4>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Defaults to your account name"
              className={fieldInput}
            />
          </div>

          {/* Publish date */}
          <div>
            <h4 className={fieldLabel}>Publish date</h4>
            <input
              form={editorFormId}
              type="date"
              name="publishDate"
              value={publishDate}
              onChange={(e) => setPublishDate(e.target.value)}
              className={fieldInput}
            />
            {isFutureDate && (
              <p className="mt-1.5 text-[11px] text-[#167a45]">
                Future date — clicking Publish will schedule it to go live automatically on this day.
              </p>
            )}
          </div>

          {/* Excerpt */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Excerpt</h4>
              <span className={cx("text-[11px] tabular-nums", excerpt.length > 160 ? "text-red-500" : "text-zinc-400")}>
                {excerpt.length}/160
              </span>
            </div>
            <textarea
              form={editorFormId}
              name="excerpt"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={3}
              placeholder="Short summary shown on cards and in search results…"
              className={cx(fieldInput, "resize-none")}
            />
          </div>
        </div>
      )}

      {panel === "seo" && (
        <div className="space-y-6">
          {/* SEO analysis */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="target" className="h-4 w-4 text-zinc-400" />
                <h4 className="text-sm font-bold text-zinc-800">SEO analysis</h4>
              </div>
              <span
                className={cx(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold",
                  seo.tone === "emerald" ? "bg-[#ecfdf3] text-[#167a45]" : seo.tone === "amber" ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600",
                )}
              >
                {seo.rating}
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100">
              <div
                className={cx(
                  "h-full rounded-full transition-all duration-300",
                  seo.tone === "emerald" ? "bg-brand" : seo.tone === "amber" ? "bg-amber-500" : "bg-red-500",
                )}
                style={{ width: `${(seo.score / seo.total) * 100}%` }}
              />
            </div>
            <ul className="mt-3 space-y-1.5">
              {seo.checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-xs">
                  <span
                    className={cx(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                      c.ok ? "bg-[#dcfce7] text-[#167a45]" : "bg-zinc-100 text-zinc-300",
                    )}
                  >
                    <Icon name="check" className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span className={c.ok ? "text-zinc-600" : "text-zinc-400"}>{c.label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Readability */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="eye" className="h-4 w-4 text-zinc-400" />
                <h4 className="text-sm font-bold text-zinc-800">Readability</h4>
              </div>
              {readability && (
                <span
                  className={cx(
                    "num rounded-full px-2 py-0.5 text-[11px] font-bold",
                    readability.tone === "emerald"
                      ? "bg-[#ecfdf3] text-[#167a45]"
                      : readability.tone === "amber"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-600",
                  )}
                >
                  {readability.flesch}
                </span>
              )}
            </div>
            {readability ? (
              <>
                <p className="mt-2 text-xs font-semibold text-zinc-700">{readability.label}</p>
                <p className="mt-1 text-[11px] text-zinc-400">
                  <span className="num">{readability.wps}</span> words per sentence · Flesch reading ease{" "}
                  <span className="num">{readability.flesch}</span>/100
                </p>
              </>
            ) : (
              <p className="mt-2 text-[11px] text-zinc-400">
                Write at least 20 words to see a readability estimate.
              </p>
            )}
          </div>

          {/* Meta title */}
          <div>
            <h4 className={fieldLabel}>Meta title</h4>
            <input
              form={editorFormId}
              name="metaTitle"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder={title || "Custom title for search engines"}
              className={fieldInput}
            />
          </div>

          {/* Meta description */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Meta description</h4>
              <span className={cx("text-[11px] tabular-nums", metaDescription.length > 160 ? "text-red-500" : "text-zinc-400")}>
                {metaDescription.length}/160
              </span>
            </div>
            <textarea
              form={editorFormId}
              name="metaDescription"
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              rows={3}
              placeholder="One or two sentences for Google results…"
              className={cx(fieldInput, "resize-none")}
            />
          </div>

          {/* Keywords */}
          <div>
            <h4 className={fieldLabel}>Focus keywords</h4>
            <input
              form={editorFormId}
              name="keywords"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="comma, separated, keyphrases"
              className={fieldInput}
            />
          </div>

          {/* Slug */}
          <div>
            <h4 className={fieldLabel}>URL slug</h4>
            <input
              form={editorFormId}
              name="slug"
              value={displaySlug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(clientSlugify(e.target.value));
              }}
              className={cx(fieldInput, "font-mono text-xs")}
            />
            <p className="mt-1.5 truncate text-[11px] text-zinc-400" title={previewLiveUrl}>
              Public URL (once your site is connected): {previewLiveUrl}
            </p>
            {hostedPostUrl &&
              (isPublished ? (
                <a
                  href={hostedPostUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#167a45] hover:text-[#0e5c33]"
                >
                  View the published page ↗
                </a>
              ) : (
                <span className="mt-1 block text-[11px] text-zinc-400">Publish to view the live page.</span>
              ))}
          </div>

          {/* Card color */}
          <div>
            <h4 className={fieldLabel}>Card accent</h4>
            <select
              form={editorFormId}
              name="cardColor"
              value={cardColor}
              onChange={(e) => setCardColor(e.target.value)}
              className={fieldInput}
            >
              <option value="green">Green</option>
              <option value="dark">Dark</option>
              <option value="blue">Blue</option>
              <option value="purple">Purple</option>
            </select>
          </div>

          {/* Sub category */}
          <div>
            <h4 className={fieldLabel}>Sub category</h4>
            <input
              form={editorFormId}
              name="subCategory"
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
              className={fieldInput}
            />
          </div>

          {/* FAQs */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">FAQs</h4>
              <span className="text-[10px] font-semibold text-zinc-400">adds schema markup</span>
            </div>
            <div className="space-y-2.5">
              {faqs.map((faq, i) => (
                <div key={i} className="relative rounded-lg border border-zinc-200 bg-zinc-50/60 p-3">
                  <button
                    type="button"
                    onClick={() => removeFaq(i)}
                    className="absolute right-2 top-2 text-zinc-300 transition-colors hover:text-red-500"
                  >
                    <Icon name="x" className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="text"
                    value={faq.q}
                    onChange={(e) => updateFaq(i, "q", e.target.value)}
                    placeholder={`Question ${i + 1}`}
                    className="mb-1.5 w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs font-semibold outline-none focus:border-brand"
                  />
                  <textarea
                    value={faq.a}
                    onChange={(e) => updateFaq(i, "a", e.target.value)}
                    placeholder="Answer…"
                    rows={2}
                    className="w-full resize-none rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-brand"
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addFaq}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-200 py-2 text-xs font-semibold text-zinc-500 transition-colors hover:border-[#9ad3af] hover:bg-[#ecfdf3]/50 hover:text-[#0e5c33]"
            >
              <Icon name="plus" className="h-3.5 w-3.5" /> Add question
            </button>
          </div>
        </div>
      )}
    </div>
  );

  /* ------------------------------------------------------------------------ */
  /*  Render                                                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="flex h-screen flex-col bg-[#fafaf9] font-sans text-zinc-900">
      {/* ---- Publish progress toast ---- */}
      {(pending || ((state.ok || state.error) && !toastDismissed)) && (
        <div
          role={state.error ? "alert" : "status"}
          className="fade-in fixed bottom-6 right-6 z-50 max-w-sm"
        >
          {pending ? (
            <div className="flex items-center gap-3 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
              <span className="spinner" />
              {lastIntent === "publish"
                ? publishDate > todayStr
                  ? "Scheduling…"
                  : "Publishing…"
                : lastIntent === "unpublish"
                  ? "Unpublishing…"
                  : "Saving…"}
            </div>
          ) : state.error ? (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-white px-4 py-3 shadow-xl">
              <XCircleIcon size={20} weight="fill" className="mt-0.5 shrink-0 text-red-500" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-red-700">Couldn&apos;t save</p>
                <p className="mt-0.5 text-xs text-zinc-500">{state.error}</p>
              </div>
              <button
                onClick={() => setToastDismissed(true)}
                className="shrink-0 text-zinc-400 transition-colors hover:text-zinc-700"
                aria-label="Dismiss"
              >
                <XIcon size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-[#c8e6d1] bg-white px-4 py-3 shadow-xl">
              <CheckCircleIcon size={20} weight="fill" className="mt-0.5 shrink-0 text-brand" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-zinc-900">{state.message}</p>
                {isPublished && hostedPostUrl && (
                  <a
                    href={hostedPostUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    View live ↗
                  </a>
                )}
              </div>
              <button
                onClick={() => setToastDismissed(true)}
                className="shrink-0 text-zinc-400 transition-colors hover:text-zinc-700"
                aria-label="Dismiss"
              >
                <XIcon size={15} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ---- Top action bar ---- */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 sm:px-4">
        <Link
          href={`/dashboard/sites/${siteId}`}
          onClick={guardedLeave}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800"
        >
          <Icon name="arrowLeft" className="h-4 w-4" />
          <span className="hidden sm:inline">All posts</span>
        </Link>

        <span className="hidden h-5 w-px bg-zinc-200 sm:block" />

        <span className="hidden items-center gap-1.5 text-xs font-medium text-zinc-400 sm:flex">
          <span className={cx("h-1.5 w-1.5 rounded-full", isDirty ? "bg-amber-400" : "bg-brand")} />
          {saveLabel}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-zinc-200 bg-white p-0.5 text-xs font-semibold">
            {([
              { v: "edit", label: "Write", icon: "code", cls: "" },
              { v: "split", label: "Split", icon: "panel", cls: "hidden lg:flex" },
              { v: "preview", label: "Preview", icon: "eye", cls: "" },
            ] as const).map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setActiveView(opt.v)}
                title={`${opt.label} view`}
                className={cx(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition-colors",
                  opt.cls,
                  activeView === opt.v ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-zinc-800",
                )}
              >
                <Icon name={opt.icon} className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            ))}
          </div>

          {isPublished && hostedPostUrl && (
            <a
              href={hostedPostUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open the live published page"
              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#167a45] transition-colors hover:bg-[#ecfdf3]"
            >
              View live ↗
            </a>
          )}

          <button
            type="submit"
            form={editorFormId}
            name="intent"
            value={isPublished ? "unpublish" : "save"}
            disabled={pending}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50"
          >
            {isPublished ? "Unpublish" : "Save draft"}
          </button>

          <button
            type="submit"
            form={editorFormId}
            name="intent"
            value="publish"
            disabled={pending}
            className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1c8a4e] disabled:opacity-60"
          >
            {!pending && <Icon name="cloud" className="h-4 w-4" />}
            {primaryLabel}
          </button>

          {post && (
            <form action={deletePostAction}>
              <input type="hidden" name="postId" value={post.id} />
              <ConfirmButton
                title="Delete post?"
                message="This permanently deletes the post. This cannot be undone."
                confirmLabel="Delete post"
                pendingText="Deleting…"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <Icon name="trash" className="h-4 w-4" />
                <span className="sr-only">Delete post</span>
              </ConfirmButton>
            </form>
          )}
        </div>
      </header>

      {/* ---- Workspace ---- */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* Outline (left) — hidden in split view to give both panes room */}
        {!focusMode && outlineOpen && activeView !== "split" && (
          <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex lg:overflow-y-auto">
            <div className="flex items-center justify-between px-4 py-3.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Outline</h3>
              <button
                type="button"
                onClick={() => setOutlineOpen(false)}
                className="rounded p-1 text-zinc-300 transition-colors hover:bg-zinc-100 hover:text-zinc-600"
                title="Hide outline"
              >
                <Icon name="panel" className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="px-3 pb-2">
              <div className="relative">
                <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-300" />
                <input
                  value={headingSearch}
                  onChange={(e) => setHeadingSearch(e.target.value)}
                  placeholder="Search headings…"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-2 text-xs outline-none transition-colors focus:border-brand focus:bg-white"
                />
              </div>
            </div>
            <nav className="flex-1 overflow-y-auto px-2 pb-3">
              {filteredOutline.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-zinc-400">
                  {outline.length === 0 ? "Add ## headings to build an outline." : "No matching headings."}
                </p>
              ) : (
                filteredOutline.map((h, i) => (
                  <button
                    key={`${h.line}-${i}`}
                    type="button"
                    onClick={() => goToHeading(h.line)}
                    style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                    className="block w-full truncate rounded-md py-1.5 pr-2 text-left text-xs text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                    title={h.text}
                  >
                    {h.text}
                  </button>
                ))
              )}
            </nav>
            <div className="border-t border-zinc-100 p-2">
              <button
                type="button"
                onClick={() => insert("\n## New heading\n")}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-zinc-200 py-2 text-xs font-semibold text-zinc-500 transition-colors hover:border-[#9ad3af] hover:bg-[#ecfdf3]/50 hover:text-[#0e5c33]"
              >
                <Icon name="plus" className="h-3.5 w-3.5" /> Add heading
              </button>
            </div>
          </aside>
        )}

        {/* Editor (center) */}
        <main className="flex min-w-0 flex-1 flex-col lg:overflow-hidden">
          <div className="flex-1 lg:overflow-y-auto">
            <form
              id={editorFormId}
              action={formAction}
              onSubmit={handleEditorSubmit}
              className={cx("mx-auto w-full px-4 py-6 sm:px-8", activeView === "split" ? "max-w-6xl" : "max-w-3xl")}
            >
              <input type="hidden" name="siteId" value={siteId} />
              <input type="hidden" name="postId" value={post?.id ?? ""} />
              <input type="hidden" name="faqs" value={JSON.stringify(completedFaqs)} />

              {!focusMode && !outlineOpen && activeView !== "split" && (
                <button
                  type="button"
                  onClick={() => setOutlineOpen(true)}
                  className="mb-4 hidden items-center gap-1.5 text-xs font-semibold text-zinc-400 transition-colors hover:text-zinc-700 lg:flex"
                >
                  <Icon name="panel" className="h-3.5 w-3.5" /> Show outline
                </button>
              )}

              {/* Title + subtitle */}
              <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Post title"
                required
                className="w-full bg-transparent text-3xl font-bold leading-tight tracking-tight text-zinc-900 outline-none placeholder:text-zinc-300 sm:text-[34px]"
              />
              <input
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Write a short subtitle for your readers…"
                className="mt-2 w-full bg-transparent text-base text-zinc-500 outline-none placeholder:text-zinc-300"
              />

              {/* Editor / preview — side by side in split view */}
              <div className={cx("mt-5", activeView === "split" && "grid gap-4 lg:grid-cols-2 lg:items-start")}>
              {activeView !== "preview" && (
                <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm shadow-zinc-900/[0.03]">
                  {/* Toolbar */}
                  <div className="flex flex-wrap items-center gap-0.5 border-b border-zinc-100 bg-white px-2 py-1.5">
                    <select
                      onChange={(e) => {
                        setHeadingLevel(Number(e.target.value));
                        e.target.selectedIndex = 0;
                      }}
                      className="mr-1 h-8 rounded-md border border-zinc-200 bg-white px-2 text-xs font-semibold text-zinc-600 outline-none transition-colors hover:bg-zinc-50 focus:border-brand"
                      title="Text style"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Paragraph
                      </option>
                      <option value="0">Paragraph</option>
                      <option value="1">Heading 1</option>
                      <option value="2">Heading 2</option>
                      <option value="3">Heading 3</option>
                    </select>
                    <button type="button" title="Bold" onClick={() => surround("**")} className={cx(tbBtn, "font-serif text-sm font-bold")}>
                      B
                    </button>
                    <button type="button" title="Italic" onClick={() => surround("*")} className={cx(tbBtn, "font-serif text-sm font-bold italic")}>
                      I
                    </button>
                    <button type="button" title="Strikethrough" onClick={() => surround("~~")} className={cx(tbBtn, "font-serif text-sm font-bold line-through")}>
                      S
                    </button>
                    <button type="button" title="Inline code" onClick={() => surround("`")} className={tbBtn}>
                      <Icon name="code" className="h-4 w-4" />
                    </button>
                    <span className="mx-1 h-5 w-px bg-zinc-200" />
                    <button type="button" title="Bulleted list" onClick={() => prefixLine("- ")} className={tbBtn}>
                      <Icon name="listBullet" className="h-4 w-4" />
                    </button>
                    <button type="button" title="Numbered list" onClick={() => prefixLine("1. ")} className={tbBtn}>
                      <Icon name="listOrdered" className="h-4 w-4" />
                    </button>
                    <button type="button" title="Quote" onClick={() => prefixLine("> ")} className={tbBtn}>
                      <Icon name="quote" className="h-4 w-4" />
                    </button>
                    <span className="mx-1 h-5 w-px bg-zinc-200" />
                    <button type="button" title="Link" onClick={() => surround("[", "](https://)", "link text")} className={tbBtn}>
                      <Icon name="link" className="h-4 w-4" />
                    </button>
                    <button type="button" title="Insert image" disabled={uploading} onClick={() => contentImgRef.current?.click()} className={tbBtn}>
                      <Icon name="image" className="h-4 w-4" />
                    </button>
                    <button type="button" title="Table" onClick={() => insert("\n\n| Column | Column |\n| --- | --- |\n| Cell | Cell |\n\n")} className={tbBtn}>
                      <Icon name="table" className="h-4 w-4" />
                    </button>
                    <button type="button" title="Divider" onClick={() => insert("\n\n---\n\n")} className={tbBtn}>
                      <Icon name="minus" className="h-4 w-4" />
                    </button>
                    <input ref={contentImgRef} type="file" accept="image/*" hidden onChange={onContentImage} />
                    <span className="ml-auto pr-1 text-[11px] font-medium text-zinc-400">
                      {uploading ? "Uploading…" : `${words} words`}
                    </span>
                  </div>
                  <textarea
                    ref={textareaRef}
                    name="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Start writing in Markdown…&#10;&#10;## A section heading&#10;&#10;Your story goes here."
                    className="min-h-[52vh] w-full resize-none border-none bg-white p-5 font-mono text-[13.5px] leading-relaxed text-zinc-700 outline-none sm:p-6 lg:min-h-[calc(100vh-15rem)]"
                  />
                </div>
              )}
              {activeView !== "edit" && (
                <div className={cx("rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm shadow-zinc-900/[0.03]", activeView !== "split" && "sm:p-10")}>
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" className="mb-6 max-h-80 w-full rounded-xl object-cover" />
                  )}
                  <h1 className="text-3xl font-bold leading-tight tracking-tight text-zinc-900">{title || "Untitled post"}</h1>
                  {excerpt && <p className="mt-2 text-lg text-zinc-500">{excerpt}</p>}
                  <div className="prose-body mt-6 text-[15px] text-zinc-700" dangerouslySetInnerHTML={{ __html: previewHtml }} />
                  {completedFaqs.length > 0 && (
                    <section className="mt-10 border-t border-zinc-100 pt-6">
                      <h2 className="mb-3 text-xl font-bold text-zinc-800">FAQs</h2>
                      <div className="space-y-2">
                        {completedFaqs.map((faq, i) => (
                          <details key={`${faq.q}-${i}`} className="rounded-lg border border-zinc-200 bg-zinc-50">
                            <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-zinc-800">{faq.q}</summary>
                            <p className="px-4 pb-4 text-sm text-zinc-600">{faq.a}</p>
                          </details>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}
              </div>
            </form>
          </div>

          {/* Bottom status bar */}
          <div className="flex shrink-0 items-center justify-between border-t border-zinc-200 bg-white px-4 py-2 text-[11px] font-medium text-zinc-400 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="tabular-nums">{words} words</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden tabular-nums sm:inline">{readingTime} min read</span>
              <span>·</span>
              <span className="text-zinc-500">{statusLabel}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveView(activeView === "edit" ? "preview" : "edit")}
                className="rounded-md px-2 py-1 font-semibold transition-colors hover:bg-zinc-100 hover:text-zinc-700"
              >
                {activeView === "edit" ? "Preview" : "Markdown"}
              </button>
              <button
                type="button"
                onClick={() => setFocusMode((v) => !v)}
                className={cx(
                  "flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold transition-colors",
                  focusMode ? "bg-[#ecfdf3] text-[#167a45]" : "hover:bg-zinc-100 hover:text-zinc-700",
                )}
                title="Focus mode"
              >
                <Icon name="maximize" className="h-3.5 w-3.5" />
                Focus
              </button>
            </div>
          </div>
        </main>

        {/* Settings (right) */}
        {!focusMode && (
          <aside className="w-full shrink-0 border-t border-zinc-200 bg-[#fdfdfc] p-4 sm:p-5 lg:w-[340px] lg:border-l lg:border-t-0 lg:overflow-y-auto">
            {settingsPanel}
          </aside>
        )}
      </div>
    </div>
  );
}
