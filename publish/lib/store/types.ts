/**
 * Content store abstraction (spec §9: "design the store behind a small interface
 * so GitLab/Bitbucket/S3 can be swapped later"). Two adapters ship:
 *   - github.ts : production — the customer's Git repo via the Contents API.
 *   - fs.ts     : local dev — an on-disk folder, so you can build with no token.
 *
 * `sha` is the store's optimistic-concurrency token. For GitHub it's the git blob
 * sha; the FS adapter computes the identical git-blob sha so semantics match and
 * stale-write detection (spec §16) works the same in dev and prod.
 */

export type Entry = {
  /** Repo-relative path, e.g. "content/blog/2026-07-09-hello.md". */
  path: string;
  /** Content sha for concurrency / change detection. */
  sha: string;
};

export type FileData = {
  content: string;
  sha: string;
};

export type WriteResult = {
  sha: string;
  /** Public URL, when the adapter can resolve one (used for media uploads). */
  url?: string;
};

export interface ContentStore {
  /** List files directly under `dir` (non-recursive). Missing dir → []. */
  list(dir: string): Promise<Entry[]>;

  /** Read a UTF-8 text file. Missing → null. */
  read(path: string): Promise<FileData | null>;

  /** Read a binary file. Missing → null. */
  readBinary(path: string): Promise<Buffer | null>;

  /**
   * Create or update a text file. Pass `sha` to update an existing file; omit it
   * to create. A sha mismatch must throw `StaleWriteError` so callers can offer a
   * reload instead of clobbering someone else's edit.
   */
  write(path: string, content: string, message: string, sha?: string): Promise<WriteResult>;

  /** Create or update a binary file (media). */
  writeBinary(path: string, data: Buffer, message: string): Promise<WriteResult>;

  /** Delete a file. `sha` is required (safety). Missing file is a no-op. */
  remove(path: string, message: string, sha: string): Promise<void>;
}

export class StaleWriteError extends Error {
  constructor(path: string) {
    super(`The file "${path}" changed since you loaded it. Reload to see the latest version.`);
    this.name = "StaleWriteError";
  }
}

export class StoreError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "StoreError";
  }
}
