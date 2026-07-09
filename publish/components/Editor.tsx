"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Wysiwyg, { type WysiwygHandle } from "./Wysiwyg";
import MediaLibrary from "./MediaLibrary";
import { htmlToMarkdown, markdownToHtml, looksLikeHtml } from "@/lib/richtext";

type FaqItem = { q: string; a: string };
type CollectionMeta = { key: string; path: string; title: string };

export type InitialPost = {
  collection: string;
  path: string;
  sha: string;
  slug: string;
  draft: boolean;
  title: string;
  description: string;
  date: string;
  metaTitle: string;
  canonical: string;
  keywords: string;
  noindex: boolean;
  cover: string;
  coverAlt: string;
  category: string;
  author: string;
  tags: string[];
  faq: FaqItem[];
  body: string;
};

function cx(...p: (string | false | null | undefined)[]) {
  return p.filter(Boolean).join(" ");
}
function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
function wordCountOf(html: string) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ").trim();
  return text ? text.split(/\s+/).length : 0;
}

function Icon({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const D = {
  back: "M19 12H5M12 19l-7-7 7-7",
  trash: "M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2",
  cloud: "M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z",
};

export default function Editor({
  mode,
  username,
  collections,
  initialCollection,
  post,
}: {
  mode: "new" | "edit";
  username: string;
  collections: CollectionMeta[];
  initialCollection: string;
  post?: InitialPost;
}) {
  const router = useRouter();

  const initialHtml = useMemo(
    () => (post ? (looksLikeHtml(post.body) ? post.body : markdownToHtml(post.body)) : ""),
    [post],
  );

  const [collection, setCollection] = useState(post?.collection ?? initialCollection);
  const [title, setTitle] = useState(post?.title ?? "");
  const [description, setDescription] = useState(post?.description ?? "");
  const [date, setDate] = useState(() => post?.date ?? new Date().toISOString().slice(0, 10));
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(post));
  const [metaTitle, setMetaTitle] = useState(post?.metaTitle ?? "");
  const [canonical, setCanonical] = useState(post?.canonical ?? "");
  const [keywords, setKeywords] = useState(post?.keywords ?? "");
  const [noindex, setNoindex] = useState(post?.noindex ?? false);
  const [cover, setCover] = useState(post?.cover ?? "");
  const [coverAlt, setCoverAlt] = useState(post?.coverAlt ?? "");
  const [author, setAuthor] = useState(post?.author ?? "");
  const [tags, setTags] = useState((post?.tags ?? []).join(", "));
  const [faq, setFaq] = useState<FaqItem[]>(post?.faq ?? []);
  const [bodyHtml, setBodyHtml] = useState(initialHtml);

  const [panel, setPanel] = useState<"post" | "seo">("post");
  const [busy, setBusy] = useState<null | "save" | "publish" | "delete">(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<"body" | "cover">("body");
  const [restorable, setRestorable] = useState<Record<string, unknown> | null>(null);

  const [original, setOriginal] = useState(post ? { collection: post.collection, path: post.path, sha: post.sha } : null);
  const [isLive, setIsLive] = useState(post ? !post.draft : false);

  const wysiwyg = useRef<WysiwygHandle>(null);
  const draftKey = useRef(post?.path ? `pubdraft:${post.path}` : `pubdraft:new-${initialCollection}`);

  const displaySlug = slugEdited ? slug : slugify(title);
  const words = wordCountOf(bodyHtml);
  const readTime = Math.max(1, Math.round(words / 200));

  const snapshot = useMemo(
    () =>
      JSON.stringify({ collection, title, description, date, displaySlug, metaTitle, canonical, keywords, noindex, cover, coverAlt, author, tags, faq, bodyHtml }),
    [collection, title, description, date, displaySlug, metaTitle, canonical, keywords, noindex, cover, coverAlt, author, tags, faq, bodyHtml],
  );
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const dirty = snapshot !== savedSnapshot;

  // Unsaved-changes guard.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Offer to restore a local draft left by a previous session/refresh.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey.current);
      if (raw) setRestorable(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave to localStorage while there are unsaved changes; clear once saved.
  useEffect(() => {
    const key = draftKey.current;
    if (!dirty) {
      localStorage.removeItem(key);
      return;
    }
    const t = setTimeout(() => {
      const data = { collection, title, description, date, slug: displaySlug, slugEdited, metaTitle, canonical, keywords, noindex, cover, coverAlt, author, tags, faq, bodyHtml, _ts: Date.now() };
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        /* quota / private mode — ignore */
      }
    }, 800);
    return () => clearTimeout(t);
  }, [snapshot, dirty, collection, title, description, date, displaySlug, slugEdited, metaTitle, canonical, keywords, noindex, cover, coverAlt, author, tags, faq, bodyHtml]);

  function restoreDraft() {
    const d = restorable;
    if (!d) return;
    setCollection(String(d.collection ?? collection));
    setTitle(String(d.title ?? ""));
    setDescription(String(d.description ?? ""));
    setDate(String(d.date ?? date));
    if (typeof d.slug === "string") {
      setSlug(slugify(d.slug));
      setSlugEdited(Boolean(d.slugEdited));
    }
    setMetaTitle(String(d.metaTitle ?? ""));
    setCanonical(String(d.canonical ?? ""));
    setKeywords(String(d.keywords ?? ""));
    setNoindex(Boolean(d.noindex));
    setCover(String(d.cover ?? ""));
    setCoverAlt(String(d.coverAlt ?? ""));
    setAuthor(String(d.author ?? ""));
    setTags(String(d.tags ?? ""));
    setFaq(Array.isArray(d.faq) ? (d.faq as FaqItem[]) : []);
    const html = String(d.bodyHtml ?? "");
    setBodyHtml(html);
    wysiwyg.current?.setHtml(html);
    setRestorable(null);
  }
  function discardDraft() {
    localStorage.removeItem(draftKey.current);
    setRestorable(null);
  }

  function payload(publish: boolean) {
    return {
      collection,
      publish,
      original,
      body: htmlToMarkdown(bodyHtml),
      frontmatter: {
        title,
        description,
        date,
        slug: displaySlug,
        metaTitle,
        canonical,
        keywords,
        noindex,
        cover,
        coverAlt,
        author,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        faq: faq.map((f) => ({ q: f.q.trim(), a: f.a.trim() })).filter((f) => f.q && f.a),
      },
    };
  }

  async function save(publish: boolean): Promise<{ collection: string; slug: string } | null> {
    setNotice(null);
    setBusy(publish ? "publish" : "save");
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload(publish)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error || "Could not save." });
        return null;
      }
      localStorage.removeItem(draftKey.current);
      setOriginal({ collection: data.collection, path: data.path, sha: data.sha });
      setIsLive(!data.draft);
      setSavedSnapshot(snapshot);
      draftKey.current = `pubdraft:${data.path}`;
      setNotice({ kind: "ok", text: data.draft ? "Saved as draft." : "Published — live in about a minute." });
      if (mode === "new" || !post) {
        window.history.replaceState(null, "", `/edit/${data.collection}/${data.slug}`);
      }
      return { collection: data.collection, slug: data.slug };
    } catch {
      setNotice({ kind: "error", text: "Network error. Your work is saved locally — try again." });
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function onPreview() {
    // Open the tab synchronously (user gesture) so it isn't popup-blocked, then
    // fill it with the CURRENT state rendered by the production renderer — no save.
    const w = window.open("", "_blank");
    if (!w) {
      setNotice({ kind: "error", text: "Allow pop-ups to open the preview." });
      return;
    }
    w.document.write("<!doctype html><meta charset=utf-8><body style='font:15px system-ui;padding:40px;color:#64748b'>Rendering preview…</body>");
    try {
      const res = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, frontmatter: payload(isLive).frontmatter, body: htmlToMarkdown(bodyHtml) }),
      });
      const html = await res.text();
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      w.location.replace(url);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      try {
        w.document.body.innerHTML = "Preview failed — close this tab and try again.";
      } catch {
        /* ignore */
      }
    }
  }

  async function onDelete() {
    if (!original) return;
    if (!window.confirm("Delete this post? It's removed from the site, but recoverable from history.")) return;
    setBusy("delete");
    try {
      const res = await fetch("/api/posts/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection: original.collection, path: original.path, sha: original.sha }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice({ kind: "error", text: data.error || "Could not delete." });
        setBusy(null);
        return;
      }
      localStorage.removeItem(draftKey.current);
      setSavedSnapshot(snapshot);
      router.replace("/");
      router.refresh();
    } catch {
      setNotice({ kind: "error", text: "Network error deleting the post." });
      setBusy(null);
    }
  }

  async function uploadImage(file: File): Promise<{ url: string; name: string } | null> {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error || "Upload failed." });
        return null;
      }
      return { url: data.url, name: data.name };
    } catch {
      setNotice({ kind: "error", text: "Upload failed (network)." });
      return null;
    }
  }

  function confirmLeave(e: MouseEvent) {
    if (dirty && !window.confirm("You have unsaved changes. Leave without saving?")) e.preventDefault();
  }

  const finput = "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 outline-none transition-colors placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15";
  const flabel = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-zinc-400";
  const saveState = busy ? "Saving…" : dirty ? "Unsaved changes" : original ? "Saved" : "Draft";

  return (
    <div className="flex h-screen flex-col bg-[#f7f8fa]">
      <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-zinc-200 bg-white px-3 py-1.5 sm:h-14 sm:flex-nowrap sm:px-4 sm:py-0">
        <Link href="/" onClick={confirmLeave} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800">
          <Icon d={D.back} />
          <span className="hidden sm:inline">All posts</span>
        </Link>
        <span className="hidden h-5 w-px bg-zinc-200 sm:block" />
        <span className="hidden items-center gap-1.5 text-xs font-medium text-zinc-400 sm:flex">
          <span className={cx("h-1.5 w-1.5 rounded-full", dirty ? "bg-amber-400" : "bg-emerald-500")} />
          {saveState}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <button onClick={onPreview} disabled={busy !== null} className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50">
            Preview ↗
          </button>
          <button onClick={() => save(false)} disabled={busy !== null} className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50">
            {isLive ? "Unpublish" : "Save draft"}
          </button>
          <button onClick={() => save(true)} disabled={busy !== null} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60">
            {busy === "publish" ? null : <Icon d={D.cloud} />}
            {busy === "publish" ? "Publishing…" : isLive ? "Update" : "Publish"}
          </button>
          {original && (
            <button onClick={onDelete} disabled={busy !== null} title="Delete post" className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50">
              <Icon d={D.trash} />
            </button>
          )}
        </div>
      </header>

      {restorable && (
        <div className="flex shrink-0 items-center justify-center gap-3 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
          <span>You have unsaved changes from a previous session.</span>
          <button onClick={restoreDraft} className="rounded-md bg-amber-600 px-2.5 py-1 text-white transition-colors hover:bg-amber-700">Restore</button>
          <button onClick={discardDraft} className="rounded-md px-2.5 py-1 text-amber-700 transition-colors hover:bg-amber-100">Discard</button>
        </div>
      )}

      {notice && (
        <div className={cx("shrink-0 px-4 py-2 text-center text-xs font-semibold sm:px-6", notice.kind === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>
          {notice.text}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <main className="flex min-w-0 flex-1 flex-col lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Post title" className="w-full bg-transparent text-3xl font-bold leading-tight tracking-tight text-zinc-900 outline-none placeholder:text-zinc-300" />
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Write a short description (used for SEO and cards)…" className="mt-2 w-full bg-transparent text-base text-zinc-500 outline-none placeholder:text-zinc-300" />

            <div className="mt-5">
              <Wysiwyg
                ref={wysiwyg}
                initialHtml={initialHtml}
                onChange={setBodyHtml}
                onOpenMedia={() => { setMediaTarget("body"); setMediaOpen(true); }}
                uploadImage={uploadImage}
              />
              <p className="mt-2 text-right text-[11px] font-medium text-zinc-400">{words} words · {readTime} min read</p>
            </div>
          </div>
        </main>

        <aside className="w-full shrink-0 border-t border-zinc-200 bg-[#fcfcfd] p-4 sm:p-5 lg:w-[340px] lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="flex rounded-lg bg-zinc-100 p-1 text-sm font-semibold">
            {(["post", "seo"] as const).map((t) => (
              <button key={t} onClick={() => setPanel(t)} className={cx("flex-1 rounded-md py-1.5 capitalize transition-colors", panel === t ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800")}>
                {t === "seo" ? "SEO" : "Post"}
              </button>
            ))}
          </div>

          {panel === "post" ? (
            <div className="mt-6 space-y-6">
              <Field label="Section">
                <select value={collection} onChange={(e) => setCollection(e.target.value)} className={finput}>
                  {collections.map((c) => (
                    <option key={c.key} value={c.key}>{c.title}</option>
                  ))}
                </select>
              </Field>
              <Field label="Publish date">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={finput} />
              </Field>
              <Field label="URL slug">
                <input value={displaySlug} onChange={(e) => { setSlugEdited(true); setSlug(slugify(e.target.value)); }} className={cx(finput, "font-mono text-xs")} />
                <p className="mt-1.5 truncate text-[11px] text-zinc-400">/{collections.find((c) => c.key === collection)?.path}/{displaySlug || "…"}</p>
              </Field>
              <Field label="Tags">
                <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="comma, separated" className={finput} />
              </Field>
              <Field label="Author">
                <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Defaults to the brand name" className={finput} />
              </Field>
              <Field label="Cover image">
                <button type="button" onClick={() => { setMediaTarget("cover"); setMediaOpen(true); }} className="w-full rounded-lg border border-dashed border-zinc-200 py-2 text-xs font-semibold text-zinc-500 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 hover:text-emerald-700">
                  {cover ? "Change cover image" : "Choose from media library"}
                </button>
                {cover && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cover} alt={coverAlt} className="mt-2 h-28 w-full rounded-lg object-cover" />
                    <input value={coverAlt} onChange={(e) => setCoverAlt(e.target.value)} placeholder="Alt text (accessibility + image SEO)" className={cx(finput, "mt-2")} />
                    <button type="button" onClick={() => setCover("")} className="mt-1 text-[11px] font-semibold text-red-500 hover:text-red-700">Remove cover</button>
                  </>
                )}
              </Field>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              <div className="flex items-center justify-between">
                <span className={cx("rounded-full px-2.5 py-1 text-[11px] font-bold", description.length >= 50 && description.length <= 160 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>
                  {description.length >= 50 && description.length <= 160 ? "SEO: Good" : "SEO: Improve"}
                </span>
                <span className="text-[11px] text-zinc-400">{description.length}/160 desc</span>
              </div>
              <Field label="Meta title (overrides <title>)">
                <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder={title} className={finput} />
              </Field>
              <Field label="Canonical URL (override)">
                <input value={canonical} onChange={(e) => setCanonical(e.target.value)} placeholder="Leave blank for the default" className={finput} />
              </Field>
              <Field label="Keywords">
                <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="comma, separated" className={finput} />
              </Field>
              <label className="flex items-center gap-2.5">
                <input type="checkbox" checked={noindex} onChange={(e) => setNoindex(e.target.checked)} className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500" />
                <span className="text-sm font-medium text-zinc-700">Hide from search engines (noindex)</span>
              </label>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className={flabel}>FAQs</span>
                  <span className="text-[10px] font-semibold text-zinc-400">adds FAQ schema</span>
                </div>
                <div className="space-y-2.5">
                  {faq.map((f, i) => (
                    <div key={i} className="relative rounded-lg border border-zinc-200 bg-zinc-50/60 p-3">
                      <button type="button" onClick={() => setFaq((c) => c.filter((_, x) => x !== i))} className="absolute right-2 top-2 text-zinc-300 hover:text-red-500">✕</button>
                      <input value={f.q} onChange={(e) => setFaq((c) => c.map((x, y) => (y === i ? { ...x, q: e.target.value } : x)))} placeholder={`Question ${i + 1}`} className="mb-1.5 w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs font-semibold outline-none focus:border-emerald-500" />
                      <textarea value={f.a} onChange={(e) => setFaq((c) => c.map((x, y) => (y === i ? { ...x, a: e.target.value } : x)))} placeholder="Answer…" rows={2} className="w-full resize-none rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-500" />
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setFaq((c) => [...c, { q: "", a: "" }])} className="mt-2 w-full rounded-lg border border-dashed border-zinc-200 py-2 text-xs font-semibold text-zinc-500 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40 hover:text-emerald-700">+ Add question</button>
              </div>
            </div>
          )}
          <p className="mt-6 text-[11px] text-zinc-400">Editing as {username}. Autosaved locally; every publish is a commit.</p>
        </aside>
      </div>

      <MediaLibrary
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onInsert={(url, alt) => {
          if (mediaTarget === "cover") {
            setCover(url);
            if (alt) setCoverAlt(alt);
          } else {
            wysiwyg.current?.insertImage(url, alt);
          }
        }}
      />
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{label}</span>
      {children}
    </div>
  );
}
