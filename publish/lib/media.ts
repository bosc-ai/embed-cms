import "server-only";
import { randomBytes } from "crypto";
import { getStore } from "./store";

/**
 * Media handling (spec §6.4). Uploads are validated, filename-sanitized, and
 * (when sharp is available) auto-optimized — EXIF stripped, oriented, resized to
 * a sane max, and re-encoded to WebP. Big unoptimized images are the #1 Core Web
 * Vitals killer, so this happens at ingestion and the writer never thinks about it.
 * Files are committed to assets/uploads/ in the content store.
 */

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_WIDTH = 1600;

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

export type UploadedMedia = { name: string; url: string };

export async function saveUpload(file: File, user: string): Promise<UploadedMedia> {
  const baseExt = EXT_BY_TYPE[file.type];
  if (!baseExt) {
    throw new Error("Unsupported file type. Upload a JPEG, PNG, WebP, GIF, or SVG image.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("That image is over 8 MB. Please use a smaller file.");
  }

  let buffer: Buffer = Buffer.from(await file.arrayBuffer());
  let ext = baseExt;

  // Optimize raster images (skip SVG/animated GIF). Degrades gracefully if sharp
  // isn't installed — the original (validated) file is stored instead.
  if (file.type !== "image/svg+xml" && file.type !== "image/gif") {
    const optimized = await optimize(buffer);
    if (optimized) {
      buffer = optimized.data;
      ext = optimized.ext;
    }
  }

  const name = `${Date.now()}-${randomBytes(3).toString("hex")}-${sanitizeName(file.name)}.${ext}`;
  const path = `assets/uploads/${name}`;
  const res = await (await getStore()).writeBinary(path, buffer, `Upload ${name} via Publish — ${user}`);
  return { name, url: res.url ?? `/${path}` };
}

/** List previously uploaded media, newest first. */
export async function listUploads(): Promise<UploadedMedia[]> {
  const entries = await (await getStore()).list("assets/uploads");
  return entries
    .filter((e) => /\.(jpe?g|png|webp|gif|svg)$/i.test(e.path))
    .map((e) => ({ name: e.path.split("/").pop() || e.path, url: "/" + e.path }))
    .sort((a, b) => (a.name < b.name ? 1 : -1));
}

async function optimize(buffer: Buffer): Promise<{ data: Buffer; ext: string } | null> {
  try {
    const sharp = (await import("sharp")).default;
    const img = sharp(buffer).rotate(); // apply EXIF orientation, then metadata is dropped
    const meta = await img.metadata();
    const pipeline = (meta.width ?? 0) > MAX_WIDTH ? img.resize({ width: MAX_WIDTH }) : img;
    const data = await pipeline.webp({ quality: 80 }).toBuffer();
    return { data: Buffer.from(data), ext: "webp" };
  } catch {
    return null; // sharp unavailable → keep the original
  }
}

function sanitizeName(name: string): string {
  return (
    name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "image"
  );
}
