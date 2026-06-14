"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { marked } from "marked";
import { savePostAction, deletePostAction } from "@/lib/actions";
import type { FormState } from "@/lib/types";
import ConfirmButton from "./ConfirmButton";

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
};

const TYPES = [
  { value: "blog", label: "Blog" },
  { value: "article", label: "Article" },
  { value: "case-study", label: "Case study" },
  { value: "resource", label: "Resource" },
];

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (isNaN(dt.getTime())) return "";
  const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function PostEditor({
  siteId,
  post,
}: {
  siteId: string;
  post?: PostData;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    savePostAction,
    {}
  );
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [cover, setCover] = useState(post?.coverImage ?? "");
  const [publishDate, setPublishDate] = useState(toLocalInput(post?.publishedAt ?? null));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const contentImgRef = useRef<HTMLInputElement>(null);

  const isPublished = post?.status === "published";
  const isScheduled =
    isPublished && !!post?.publishedAt && new Date(post.publishedAt).getTime() > Date.now();
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readingTime = Math.max(1, Math.round(words / 200));
  const previewHtml = marked.parse(content || "*Nothing to preview yet.*", {
    async: false,
  }) as string;

  /* ---- Markdown toolbar helpers ---- */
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
    if (!ta) return;
    const start = ta.selectionStart;
    const next = content.slice(0, start) + text + content.slice(start);
    setContent(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + text.length;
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
  async function onContentImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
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
  async function onCoverImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      setCover(await uploadFile(file));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  const tbBtn =
    "rounded px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/dashboard/sites/${siteId}`}
          className="text-sm text-slate-500 hover:text-slate-700"
        >
          ← Back to site
        </Link>
        {post && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isScheduled
                ? "bg-sky-100 text-sky-700"
                : isPublished
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {isScheduled ? "Scheduled" : isPublished ? "Published" : "Draft"}
          </span>
        )}
      </div>

      <form action={formAction} className="space-y-5">
        <input type="hidden" name="siteId" value={siteId} />
        {post && <input type="hidden" name="postId" value={post.id} />}
        {/* ISO datetime carried separately so scheduling is timezone-correct */}
        <input
          type="hidden"
          name="publishDate"
          value={publishDate ? new Date(publishDate).toISOString() : ""}
        />

        <input
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Post title"
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-xl font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
        />

        {/* Meta row */}
        <div className="grid gap-4 sm:grid-cols-3">
          <label>
            <span className="mb-1 block text-sm font-medium text-slate-700">Type</span>
            <select
              name="type"
              defaultValue={post?.type ?? "blog"}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Slug <span className="text-slate-400">(optional — auto from title)</span>
            </span>
            <input
              name="slug"
              defaultValue={post?.slug ?? ""}
              placeholder="my-post"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        </div>

        {/* Excerpt + tags */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="mb-1 block text-sm font-medium text-slate-700">Excerpt</span>
            <input
              name="excerpt"
              defaultValue={post?.excerpt ?? ""}
              placeholder="Short summary shown in the list"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label>
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Tags <span className="text-slate-400">(comma-separated)</span>
            </span>
            <input
              name="tags"
              defaultValue={post?.tags ?? ""}
              placeholder="growth, product, seo"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        </div>

        {/* Cover image */}
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Cover image</span>
          <div className="flex gap-2">
            <input
              name="coverImage"
              value={cover}
              onChange={(e) => setCover(e.target.value)}
              placeholder="https://…/image.jpg or upload →"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Upload
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={onCoverImage}
            />
          </div>
        </div>

        {/* Editor + preview */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Content <span className="text-slate-400">(Markdown)</span>
              </span>
              <span className="text-xs text-slate-400">
                {words} words · {readingTime} min read
              </span>
            </div>
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-1 rounded-t-lg border border-b-0 border-slate-300 bg-slate-50 px-2 py-1">
              <button type="button" className={tbBtn} onClick={() => surround("**")} title="Bold">
                <strong>B</strong>
              </button>
              <button type="button" className={`${tbBtn} italic`} onClick={() => surround("*")} title="Italic">
                I
              </button>
              <button type="button" className={tbBtn} onClick={() => prefixLine("## ")} title="Heading">
                H2
              </button>
              <button type="button" className={tbBtn} onClick={() => prefixLine("- ")} title="List">
                • List
              </button>
              <button type="button" className={tbBtn} onClick={() => prefixLine("> ")} title="Quote">
                ❝
              </button>
              <button type="button" className={tbBtn} onClick={() => surround("`")} title="Code">
                {"</>"}
              </button>
              <button
                type="button"
                className={tbBtn}
                onClick={() => insert("[text](https://)")}
                title="Link"
              >
                🔗
              </button>
              <button
                type="button"
                className={tbBtn}
                onClick={() => contentImgRef.current?.click()}
                title="Insert image"
                disabled={uploading}
              >
                {uploading ? "Uploading…" : "🖼 Image"}
              </button>
              <input
                ref={contentImgRef}
                type="file"
                accept="image/*"
                hidden
                onChange={onContentImage}
              />
            </div>
            <textarea
              ref={textareaRef}
              name="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={"# Heading\n\nWrite your post in **Markdown**…"}
              className="h-[26rem] w-full resize-y rounded-b-lg border border-slate-300 bg-white p-4 font-mono text-sm outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
            />
            {uploadError && (
              <p className="mt-1 text-sm text-red-600">{uploadError}</p>
            )}
          </div>
          <div>
            <span className="mb-1 block text-sm font-medium text-slate-700">Preview</span>
            <div className="h-[29.5rem] overflow-y-auto rounded-lg border border-slate-200 bg-white p-5">
              {cover && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={cover} alt="" className="mb-4 w-full rounded-lg object-cover" />
              )}
              {title && <h1 className="mb-3 text-2xl font-bold">{title}</h1>}
              <div className="prose-body" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
          </div>
        </div>

        {/* SEO + scheduling */}
        <details className="rounded-lg border border-slate-200 bg-white">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-slate-700">
            SEO &amp; scheduling
          </summary>
          <div className="grid gap-4 border-t border-slate-200 p-4 sm:grid-cols-2">
            <label>
              <span className="mb-1 block text-sm font-medium text-slate-700">
                SEO title <span className="text-slate-400">(defaults to post title)</span>
              </span>
              <input
                name="metaTitle"
                defaultValue={post?.metaTitle ?? ""}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label>
              <span className="mb-1 block text-sm font-medium text-slate-700">Publish date</span>
              <input
                type="datetime-local"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
              />
              <span className="mt-1 block text-xs text-slate-400">
                Set a future date to schedule. It goes live automatically.
              </span>
            </label>
            <label className="sm:col-span-2">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                SEO description <span className="text-slate-400">(defaults to excerpt)</span>
              </span>
              <textarea
                name="metaDescription"
                defaultValue={post?.metaDescription ?? ""}
                rows={2}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>
        </details>

        {/* Status messages */}
        {state.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        )}
        {state.ok && state.message && (
          <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{state.message}</p>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            name="intent"
            value="save"
            disabled={pending}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save"}
          </button>

          {isPublished ? (
            <button
              type="submit"
              name="intent"
              value="unpublish"
              disabled={pending}
              className="rounded-lg border border-amber-300 bg-amber-50 px-5 py-2 font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
            >
              Unpublish
            </button>
          ) : (
            <button
              type="submit"
              name="intent"
              value="publish"
              disabled={pending}
              className="rounded-lg bg-brand px-5 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {publishDate && new Date(publishDate).getTime() > Date.now()
                ? "Schedule"
                : "Publish"}
            </button>
          )}
        </div>
      </form>

      {post && (
        <form action={deletePostAction} className="border-t border-slate-200 pt-5">
          <input type="hidden" name="postId" value={post.id} />
          <ConfirmButton
            message={`Delete "${post.title}"? This cannot be undone.`}
            className="text-sm font-medium text-red-600 hover:text-red-700"
          >
            Delete this post
          </ConfirmButton>
        </form>
      )}
    </div>
  );
}
