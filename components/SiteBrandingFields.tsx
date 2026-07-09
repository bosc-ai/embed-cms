"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ImageSquareIcon } from "@phosphor-icons/react/dist/ssr";

const PRESETS = [
  "#22a45d", // brand green
  "#4f46e5", // indigo
  "#2563eb", // blue
  "#7c3aed", // violet
  "#db2777", // pink
  "#dc2626", // red
  "#d97706", // amber
  "#0d9488", // teal
  "#334155", // slate
];

// Minimal shape of the browser EyeDropper API (Chrome/Edge).
type EyeDropperResult = { sRGBHex: string };
type EyeDropperInstance = { open: () => Promise<EyeDropperResult> };
type EyeDropperCtor = new () => EyeDropperInstance;

export default function SiteBrandingFields({
  defaultLogoUrl,
  defaultColor,
}: {
  defaultLogoUrl?: string | null;
  defaultColor: string;
}) {
  const [logo, setLogo] = useState(defaultLogoUrl ?? "");
  const [color, setColor] = useState(defaultColor || "#22a45d");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // EyeDropper isn't in every browser (Chrome/Edge only). useSyncExternalStore
  // detects it on the client without a hydration mismatch or setState-in-effect:
  // the server snapshot is false, the client snapshot reflects real support.
  const canEyedrop = useSyncExternalStore(
    () => () => {},
    () => "EyeDropper" in window,
    () => false
  );

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG, or SVG).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Logo must be under 4 MB.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");
      setLogo(data.url as string);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function pickFromScreen() {
    const Ctor = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
    if (!Ctor) return;
    try {
      const { sRGBHex } = await new Ctor().open();
      if (sRGBHex) setColor(sRGBHex);
    } catch {
      // User pressed Escape / cancelled — no-op.
    }
  }

  const hexValid = /^#[0-9a-fA-F]{6}$/.test(color);

  return (
    <>
      {/* Value that submits with the parent <form>. */}
      <input type="hidden" name="logoUrl" value={logo} />

      {/* Logo */}
      <label className="block sm:col-span-2">
        <span className="label">Logo</span>
        <div className="flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-[var(--border)] bg-zinc-50">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="Site logo" className="h-full w-full object-contain p-1.5" />
            ) : (
              <ImageSquareIcon size={26} className="text-zinc-300" />
            )}
          </span>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="btn btn-secondary btn-sm"
              >
                {uploading ? (
                  <>
                    <span className="spinner" /> Uploading…
                  </>
                ) : logo ? (
                  "Replace logo"
                ) : (
                  "Upload logo"
                )}
              </button>
              {logo && !uploading && (
                <button
                  type="button"
                  onClick={() => setLogo("")}
                  className="btn btn-ghost btn-sm text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
            <span className="text-xs text-zinc-400">PNG, JPG, or SVG. Square works best.</span>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
        </div>
        {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
      </label>

      {/* Accent color */}
      <label className="block sm:col-span-2">
        <span className="label">Accent color</span>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="color"
            name="themeColor"
            value={hexValid ? color : "#22a45d"}
            onChange={(e) => setColor(e.target.value)}
            aria-label="Accent color picker"
            className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-[var(--border)] bg-white"
          />
          <input
            type="text"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            spellCheck={false}
            aria-label="Accent color hex value"
            className="input w-28 font-mono uppercase"
          />
          {canEyedrop && (
            <button
              type="button"
              onClick={pickFromScreen}
              className="btn btn-secondary btn-sm"
              title="Click anywhere on screen — like your logo — to grab that color"
            >
              <EyedropperIcon /> Pick from logo
            </button>
          )}
          <span className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Use ${c}`}
                title={c}
                className={`h-6 w-6 rounded-full border transition ${
                  color.toLowerCase() === c
                    ? "border-zinc-900 ring-2 ring-zinc-900/15"
                    : "border-black/10 hover:scale-110"
                }`}
                style={{ background: c }}
              />
            ))}
          </span>
        </div>
      </label>
    </>
  );
}

function EyedropperIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m2 22 1-1h3l9-9" />
      <path d="M3 21v-3l9-9" />
      <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
    </svg>
  );
}
