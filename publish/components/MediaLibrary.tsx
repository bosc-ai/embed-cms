"use client";

import { useEffect, useRef, useState } from "react";

type Media = { name: string; url: string };

export default function MediaLibrary({
  open,
  onClose,
  onInsert,
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (url: string, alt: string) => void;
}) {
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [alt, setAlt] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setSelected(null);
    setAlt("");
    setError("");
    setLoading(true);
    fetch("/api/media")
      .then((r) => r.json())
      .then((d) => setMedia(Array.isArray(d.media) ? d.media : []))
      .catch(() => setError("Could not load the media library."))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function upload(files: FileList | null) {
    if (!files || !files.length) return;
    setUploading(true);
    setError("");
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error || "Upload failed.");
          continue;
        }
        setMedia((m) => [{ name: data.name, url: data.url }, ...m]);
        setSelected(data.url);
      }
    } finally {
      setUploading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-zinc-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-zinc-900">Media library</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700">✕</button>
        </div>

        <div className="border-b border-zinc-100 p-4">
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              upload(e.dataTransfer.files);
            }}
            className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50/60 px-4 py-6 text-center transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
          >
            <span className="text-sm font-semibold text-zinc-600">{uploading ? "Uploading…" : "Drop images here or click to upload"}</span>
            <span className="mt-0.5 text-[11px] text-zinc-400">JPEG, PNG, WebP, GIF, SVG — optimized automatically</span>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          </div>
          {error && <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading ? (
            <p className="py-12 text-center text-sm text-zinc-400">Loading…</p>
          ) : media.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-400">No images yet. Upload one above.</p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {media.map((m) => (
                <button
                  key={m.url}
                  onClick={() => setSelected(m.url)}
                  className={`group relative aspect-square overflow-hidden rounded-lg border-2 transition-colors ${selected === m.url ? "border-emerald-500" : "border-transparent hover:border-zinc-200"}`}
                  title={m.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {selected && (
          <div className="flex flex-col gap-2 border-t border-zinc-100 p-4 sm:flex-row sm:items-center">
            <input
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Alt text (describe the image for accessibility + SEO)"
              className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => {
                onInsert(selected, alt.trim());
                onClose();
              }}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Insert image
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
