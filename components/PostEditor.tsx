"use client";

import { useActionState, useRef, useState, useEffect } from "react";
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

function toLocalInput(iso: string | null): string {
  if (!iso) {
    const today = new Date();
    return today.toISOString().slice(0, 10);
  }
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
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [metaTitle, setMetaTitle] = useState(post?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(post?.metaDescription ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [cover, setCover] = useState(post?.coverImage ?? "");
  const [publishDate, setPublishDate] = useState(toLocalInput(post?.publishedAt ?? null));
  
  // Custom Content Studio inputs
  const [cardColor, setCardColor] = useState(post?.cardColor ?? "green");
  const [subCategory, setSubCategory] = useState(post?.subCategory ?? "Tutorial");
  const [keywords, setKeywords] = useState(post?.keywords ?? "");
  const [author, setAuthor] = useState("BulkMessageSender Team");
  const [altText, setAltText] = useState("");
  
  // FAQs list state
  const [faqs, setFaqs] = useState<{ q: string; a: string }[]>(() => {
    try {
      return post?.faqs ? JSON.parse(post.faqs) : [];
    } catch {
      return [];
    }
  });

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [activeView, setActiveView] = useState<"edit" | "preview">("edit");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const contentImgRef = useRef<HTMLInputElement>(null);

  const isPublished = post?.status === "published";
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readingTime = Math.max(1, Math.round(words / 200));
  
  const previewHtml = marked.parse(content || "*Start writing in Markdown to preview your post.*", {
    async: false,
  }) as string;

  // Auto-slugify based on title changes (only for new posts)
  useEffect(() => {
    if (!post) {
      setSlug(clientSlugify(title));
    }
  }, [title, post]);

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

  const handleAddFaq = () => {
    setFaqs([...faqs, { q: "", a: "" }]);
  };

  const handleRemoveFaq = (index: number) => {
    setFaqs(faqs.filter((_, i) => i !== index));
  };

  const handleUpdateFaq = (index: number, key: "q" | "a", val: string) => {
    setFaqs(faqs.map((faq, i) => (i === index ? { ...faq, [key]: val } : faq)));
  };

  const tbBtn = "p-1.5 hover:bg-zinc-150 rounded transition text-zinc-600 text-xs font-bold font-mono outline-none";
  const fileDateStr = publishDate || new Date().toISOString().slice(0, 10);
  const localFilePath = `content/${post?.type || "blog"}/${fileDateStr}-${slug || "untitled"}.md`;
  const previewLiveUrl = `https://bulkmessagesender.com/blog/${slug || "untitled"}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] -mx-6 -my-8 flex flex-col font-sans">
      {/* 1. Header Toolbar */}
      <header className="h-16 border-b border-zinc-200 bg-white px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/sites/${siteId}`}
            className="text-zinc-500 hover:text-zinc-700 text-sm font-semibold flex items-center gap-1.5"
          >
            <span>←</span> All posts
          </Link>
          <span className="text-zinc-300">|</span>
          <span className="text-xs font-semibold text-zinc-500 truncate max-w-sm">
            {post ? `Editing: ${post.title}` : "New Post"}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {post && (
            <form action={deletePostAction}>
              <input type="hidden" name="postId" value={post.id} />
              <ConfirmButton
                message={`Delete this post permanently? This cannot be undone.`}
                className="bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold px-4 py-2 rounded-lg transition"
              >
                Delete
              </ConfirmButton>
            </form>
          )}

          <button
            type="button"
            onClick={() => setActiveView(activeView === "edit" ? "preview" : "edit")}
            className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold px-4 py-2 rounded-lg transition"
          >
            {activeView === "edit" ? "Preview" : "Edit Code"}
          </button>

          <button
            type="submit"
            form="editor-main-form"
            name="intent"
            value="save"
            disabled={pending}
            className="bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold px-4 py-2 rounded-lg transition"
          >
            Save draft
          </button>

          <button
            type="submit"
            form="editor-main-form"
            name="intent"
            value="publish"
            disabled={pending}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition"
          >
            {pending ? "Publishing…" : isPublished ? "Update live" : "Publish"}
          </button>
        </div>
      </header>

      {/* 2. Editor Layout Workspace: Responsive column stacking on mobile/tablet */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* LEFT COLUMN: Writing area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center">
          <form
            id="editor-main-form"
            action={formAction}
            className="w-full max-w-3xl space-y-6"
          >
            <input type="hidden" name="siteId" value={siteId} />
            <input type="hidden" name="postId" value={post?.id ?? ""} />
            <input type="hidden" name="faqs" value={JSON.stringify(faqs)} />

            {/* Error/Success banners */}
            {state.error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-xs font-semibold">
                {state.error}
              </div>
            )}
            {state.ok && state.message && (
              <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl text-xs font-semibold">
                {state.message}
              </div>
            )}

            {/* Title Input */}
            <input
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title..."
              required
              className="w-full text-3xl font-extrabold bg-transparent text-zinc-800 border-none outline-none placeholder-zinc-300 py-2 focus:ring-0"
            />

            {/* Editor vs Preview switch */}
            {activeView === "edit" ? (
              <div className="border border-zinc-200 bg-white rounded-xl shadow-sm overflow-hidden">
                {/* Editor Rich Toolbar */}
                <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200 bg-zinc-50 px-3 py-2">
                  <button type="button" className={tbBtn} onClick={() => surround("**")} title="Bold">
                    B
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
                  <button type="button" className={tbBtn} onClick={() => insert("[text](https://)")} title="Link">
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
                  <div className="ml-auto text-[10px] text-zinc-400 font-bold">
                    {words} words · {readingTime} min read
                  </div>
                </div>

                {/* Editor Textarea */}
                <div className="relative">
                  <textarea
                    ref={textareaRef}
                    name="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="# Heading&#10;&#10;Write content in Markdown format..."
                    className="w-full h-[32rem] p-6 outline-none border-none resize-none font-mono text-sm leading-relaxed text-zinc-700 bg-white"
                  />
                </div>
              </div>
            ) : (
              <div className="border border-zinc-200 bg-white rounded-xl shadow-sm p-8 min-h-[35rem] overflow-y-auto">
                {cover && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={cover}
                    alt=""
                    className="w-full h-auto object-cover max-h-72 rounded-xl mb-6 shadow-sm"
                  />
                )}
                <h1 className="text-3xl font-extrabold text-zinc-800 mb-4">{title || "Untitled Post"}</h1>
                <div 
                  className="prose-preview text-zinc-700 text-sm leading-relaxed space-y-4" 
                  dangerouslySetInnerHTML={{ __html: previewHtml }} 
                />
              </div>
            )}
          </form>
        </div>

        {/* RIGHT COLUMN: Settings panel - responsive width & borders */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-zinc-200 bg-white overflow-y-auto shrink-0 p-5 space-y-5">
          
          {/* COVER IMAGE CARD */}
          <div className="space-y-2 border-b border-zinc-100 pb-5">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Cover Image</h4>
            {cover ? (
              <div className="relative rounded-lg overflow-hidden group border border-zinc-200 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt="Cover image" className="w-full h-32 object-cover" />
                <button
                  type="button"
                  onClick={() => setCover("")}
                  className="absolute top-2 right-2 bg-zinc-900/80 hover:bg-zinc-900 text-white rounded-full h-6 w-6 flex items-center justify-center font-bold text-xs"
                >
                  ×
                </button>
                <input type="hidden" name="coverImage" value={cover} />
              </div>
            ) : (
              <div
                onClick={() => coverInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-200 rounded-lg p-6 text-center cursor-pointer hover:bg-zinc-50 transition"
              >
                <span className="text-xl block mb-1">📤</span>
                <span className="text-[10px] font-bold text-zinc-500 block">Drop image or click to upload</span>
                <span className="text-[9px] text-zinc-400 mt-0.5 block">JPEG, PNG, WebP — max 10MB</span>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={onCoverUpload}
                />
              </div>
            )}

            {/* Alt text field */}
            <div className="mt-3">
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Alt text</label>
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Describe image for accessibility"
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* SETTINGS CARD */}
          <div className="space-y-3 border-b border-zinc-100 pb-5">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Settings</h4>
            
            {/* Section dropdown */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Section</label>
              <select
                name="type"
                defaultValue={post?.type ?? "blog"}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              >
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Publish Date */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Date</label>
              <input
                type="date"
                name="publishDate"
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Card Color dropdown */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Card Color</label>
              <select
                name="cardColor"
                value={cardColor}
                onChange={(e) => setCardColor(e.target.value)}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              >
                <option value="green">Green</option>
                <option value="dark">Dark</option>
                <option value="blue">Blue</option>
                <option value="purple">Purple</option>
              </select>
            </div>

            {/* Author */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Author</label>
              <input
                type="text"
                name="author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Sub Category */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Sub Category</label>
              <input
                type="text"
                name="subCategory"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Read Time */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Read Time</label>
              <input
                type="text"
                readOnly
                value={`${readingTime} min read`}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-100 outline-none text-zinc-500 cursor-not-allowed"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Tags</label>
              <input
                type="text"
                name="tags"
                defaultValue={post?.tags ?? ""}
                placeholder="tag1, tag2"
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* URL Slug */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">URL Slug</label>
              <input
                type="text"
                name="slug"
                value={slug}
                onChange={(e) => setSlug(clientSlugify(e.target.value))}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Draft Checkbox */}
            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                name="draftHidden"
                id="draftHidden"
                defaultChecked={post?.status === "draft"}
                className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="draftHidden" className="text-xs text-zinc-600 font-bold select-none cursor-pointer">
                Draft (hidden from site)
              </label>
            </div>
          </div>

          {/* SEO & META CARD */}
          <div className="space-y-3 border-b border-zinc-100 pb-5">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">SEO & Meta</h4>
            
            {/* Meta Description */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Meta Description</label>
              <textarea
                name="metaDescription"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="One or two sentences for Google results..."
                rows={2}
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Meta Title */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Meta Title</label>
              <input
                type="text"
                name="metaTitle"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Custom title for Google"
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>

            {/* Keywords */}
            <div>
              <label className="text-[10px] font-bold text-zinc-500 block mb-1">Keywords</label>
              <input
                type="text"
                name="keywords"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="comma, separated, keyphrases"
                className="w-full text-xs p-2 border border-zinc-200 rounded-lg bg-zinc-50 outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {/* FAQS CARD */}
          <div className="space-y-3 border-b border-zinc-100 pb-5">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">FAQs</h4>
              <span className="text-[9px] text-zinc-400 font-bold">adds Schema markup</span>
            </div>

            <div className="space-y-3">
              {faqs.map((faq, i) => (
                <div key={i} className="border border-zinc-200 rounded-lg p-3 bg-zinc-50/50 space-y-2 relative group/faq">
                  <button
                    type="button"
                    onClick={() => handleRemoveFaq(i)}
                    className="absolute top-1 right-2 text-zinc-400 hover:text-zinc-600 font-bold text-xs"
                  >
                    ×
                  </button>
                  <div>
                    <label className="text-[9px] font-bold text-zinc-400 block mb-0.5">Q{i + 1}</label>
                    <input
                      type="text"
                      value={faq.q}
                      onChange={(e) => handleUpdateFaq(i, "q", e.target.value)}
                      placeholder="Question..."
                      className="w-full text-xs p-1.5 border border-zinc-200 rounded-md bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-zinc-400 block mb-0.5">A{i + 1}</label>
                    <textarea
                      value={faq.a}
                      onChange={(e) => handleUpdateFaq(i, "a", e.target.value)}
                      placeholder="Answer..."
                      rows={2}
                      className="w-full text-xs p-1.5 border border-zinc-200 rounded-md bg-white outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAddFaq}
              className="w-full py-2 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 border border-zinc-200 border-dashed rounded-lg text-xs font-bold transition outline-none"
            >
              + Add FAQ
            </button>
          </div>

          {/* WHERE IT GOES CARD */}
          <div className="space-y-2 pb-8">
            <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Where it goes</h4>
            <div>
              <span className="text-[9px] font-bold text-zinc-400 block mb-0.5">File</span>
              <code className="text-[10px] text-zinc-500 bg-zinc-50 border border-zinc-150 p-2 rounded-md block font-mono overflow-x-auto select-all">
                {localFilePath}
              </code>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-zinc-400 block mb-0.5">Live URL</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(previewLiveUrl)}
                  className="text-[9px] text-emerald-600 hover:text-emerald-700 font-bold"
                >
                  Copy
                </button>
              </div>
              <code className="text-[10px] text-emerald-700 bg-emerald-50/50 border border-emerald-100 p-2 rounded-md block font-mono overflow-x-auto select-all">
                {previewLiveUrl}
              </code>
            </div>
          </div>

        </aside>
      </div>
    </div>
  );
}
