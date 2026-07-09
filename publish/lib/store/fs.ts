import "server-only";
import { promises as fs, type Dirent } from "fs";
import path from "path";
import { gitBlobSha } from "./gitsha";
import { StaleWriteError, type ContentStore, type Entry, type FileData, type WriteResult } from "./types";

/**
 * Local filesystem content store for development — lets you build and publish
 * with no GitHub token. CONTENT_DIR acts as a stand-in "repo root"; repo-relative
 * paths (e.g. "content/blog/x.md") are joined onto it.
 */
export class FsStore implements ContentStore {
  private base(): string {
    return path.resolve(process.env.CONTENT_DIR || "./content-local");
  }

  /** Resolve a repo-relative path and refuse anything that escapes the root. */
  private resolveSafe(rel: string): string {
    const b = this.base();
    const p = path.resolve(b, rel);
    if (p !== b && !p.startsWith(b + path.sep)) {
      throw new Error(`Refusing path that escapes the content root: ${rel}`);
    }
    return p;
  }

  async list(dir: string): Promise<Entry[]> {
    const abs = this.resolveSafe(dir);
    let entries: Dirent[];
    try {
      entries = await fs.readdir(abs, { withFileTypes: true });
    } catch {
      return [];
    }
    const out: Entry[] = [];
    for (const d of entries) {
      if (!d.isFile()) continue;
      const buf = await fs.readFile(path.join(abs, d.name));
      out.push({ path: path.posix.join(dir, d.name), sha: gitBlobSha(buf) });
    }
    return out;
  }

  async read(p: string): Promise<FileData | null> {
    try {
      const buf = await fs.readFile(this.resolveSafe(p));
      return { content: buf.toString("utf8"), sha: gitBlobSha(buf) };
    } catch {
      return null;
    }
  }

  async readBinary(p: string): Promise<Buffer | null> {
    try {
      return await fs.readFile(this.resolveSafe(p));
    } catch {
      return null;
    }
  }

  async write(p: string, content: string, _message: string, sha?: string): Promise<WriteResult> {
    const abs = this.resolveSafe(p);
    if (sha) {
      const existing = await this.read(p);
      if (existing && existing.sha !== sha) throw new StaleWriteError(p);
    }
    await fs.mkdir(path.dirname(abs), { recursive: true });
    const buf = Buffer.from(content, "utf8");
    await fs.writeFile(abs, buf);
    return { sha: gitBlobSha(buf) };
  }

  async writeBinary(p: string, data: Buffer, _message: string): Promise<WriteResult> {
    const abs = this.resolveSafe(p);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, data);
    // The generator copies assets/ into the site root, so this is the live URL.
    return { sha: gitBlobSha(data), url: "/" + p.replace(/^\/+/, "") };
  }

  async remove(p: string, _message: string, _sha: string): Promise<void> {
    try {
      await fs.unlink(this.resolveSafe(p));
    } catch {
      // Missing file → no-op, per the interface contract.
    }
  }
}
