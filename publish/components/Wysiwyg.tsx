"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import type { ClipboardEvent, DragEvent, ReactNode } from "react";
import { cleanPastedHtml, youtubeId } from "@/lib/richtext";

export type WysiwygHandle = {
  insertImage: (url: string, alt: string) => void;
  setHtml: (html: string) => void;
  focus: () => void;
};

type Props = {
  initialHtml: string;
  onChange: (html: string) => void;
  onOpenMedia: () => void;
  uploadImage: (file: File) => Promise<{ url: string; name: string } | null>;
};

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function textToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeAttr(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}
function isBlank(html: string): boolean {
  return html.replace(/<br\s*\/?>|<p>\s*<\/p>|&nbsp;|\s/gi, "") === "";
}

const Wysiwyg = forwardRef<WysiwygHandle, Props>(function Wysiwyg(
  { initialHtml, onChange, onOpenMedia, uploadImage },
  ref,
) {
  const elRef = useRef<HTMLDivElement>(null);
  const initial = useRef(initialHtml);
  const savedRange = useRef<Range | null>(null);
  const [empty, setEmpty] = useState(isBlank(initialHtml));

  function sync() {
    const el = elRef.current;
    if (!el) return;
    setEmpty(isBlank(el.innerHTML));
    onChange(el.innerHTML);
  }

  function saveSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (elRef.current && elRef.current.contains(range.commonAncestorContainer)) {
      savedRange.current = range.cloneRange();
    }
  }

  function restoreSelection() {
    const el = elRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (savedRange.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  }

  function exec(command: string, value?: string) {
    elRef.current?.focus();
    document.execCommand(command, false, value);
    sync();
    saveSelection();
  }

  function insertHtml(html: string) {
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    sync();
    saveSelection();
  }

  useImperativeHandle(ref, () => ({
    insertImage: (url, alt) => insertHtml(`<p><img src="${escapeAttr(url)}" alt="${escapeAttr(alt)}"></p>`),
    setHtml: (html) => {
      if (elRef.current) {
        elRef.current.innerHTML = html;
        sync();
      }
    },
    focus: () => elRef.current?.focus(),
  }));

  function onPaste(e: ClipboardEvent) {
    e.preventDefault();
    const html = e.clipboardData.getData("text/html");
    const text = e.clipboardData.getData("text/plain");
    insertHtml(html ? cleanPastedHtml(html) : textToHtml(text));
  }

  async function onDrop(e: DragEvent) {
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    e.preventDefault();
    for (const file of files) {
      const media = await uploadImage(file);
      if (media) insertHtml(`<p><img src="${escapeAttr(media.url)}" alt=""></p>`);
    }
  }

  function link() {
    const url = window.prompt("Link URL", "https://");
    if (url) exec("createLink", url);
  }

  function embed() {
    const url = window.prompt("Paste a YouTube URL");
    if (!url) return;
    const id = youtubeId(url);
    if (!id) {
      window.alert("That doesn't look like a YouTube URL.");
      return;
    }
    insertHtml(
      `<p><iframe src="https://www.youtube-nocookie.com/embed/${id}" width="560" height="315" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="Embedded video"></iframe></p>`,
    );
  }

  const btn = "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900";
  const tools: { label: ReactNode; title: string; on: () => void; cls?: string }[] = [
    { label: "P", title: "Paragraph", on: () => exec("formatBlock", "P"), cls: "text-xs font-bold" },
    { label: "H2", title: "Heading 2", on: () => exec("formatBlock", "H2"), cls: "text-xs font-bold" },
    { label: "H3", title: "Heading 3", on: () => exec("formatBlock", "H3"), cls: "text-xs font-bold" },
    { label: "B", title: "Bold", on: () => exec("bold"), cls: "font-serif text-sm font-bold" },
    { label: "I", title: "Italic", on: () => exec("italic"), cls: "font-serif text-sm font-bold italic" },
    { label: "•", title: "Bulleted list", on: () => exec("insertUnorderedList"), cls: "text-sm font-bold" },
    { label: "1.", title: "Numbered list", on: () => exec("insertOrderedList"), cls: "text-xs font-bold" },
    { label: "“", title: "Quote", on: () => exec("formatBlock", "BLOCKQUOTE"), cls: "text-sm font-bold" },
    { label: "</>", title: "Code block", on: () => insertHtml("<pre><code>code</code></pre><p></p>"), cls: "font-mono text-xs font-bold" },
    { label: "Link", title: "Add link", on: link, cls: "text-xs font-bold" },
    { label: "Image", title: "Insert image", on: onOpenMedia, cls: "text-xs font-bold" },
    { label: "Embed", title: "Embed YouTube", on: embed, cls: "text-xs font-bold" },
    { label: "―", title: "Divider", on: () => insertHtml("<hr><p></p>"), cls: "text-sm font-bold" },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-zinc-100 px-2 py-1.5">
        {tools.map((t, i) => (
          <button
            key={i}
            type="button"
            title={t.title}
            onMouseDown={(e) => e.preventDefault()} /* keep the editor's selection */
            onClick={t.on}
            className={`${btn} ${t.cls ?? ""}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="relative">
        {empty && (
          <div className="pointer-events-none absolute left-5 top-5 text-[15px] text-zinc-300 sm:left-6 sm:top-6">
            Start writing… select text to format, or use the toolbar.
          </div>
        )}
        <div
          ref={elRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          spellCheck
          onInput={sync}
          onBlur={saveSelection}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          onPaste={onPaste}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
          className="prose-body min-h-[50vh] w-full p-5 text-[15px] text-zinc-800 outline-none sm:p-6 lg:min-h-[calc(100vh-17rem)]"
          dangerouslySetInnerHTML={{ __html: initial.current }}
        />
      </div>
    </div>
  );
});

export default Wysiwyg;
