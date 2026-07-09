import "server-only";
import { usingGitStore } from "../config";
import type { ContentStore } from "./types";

let cached: ContentStore | null = null;

/**
 * The active content store: GitHub in production, on-disk in local dev.
 *
 * The adapters are loaded with dynamic import so only the one in use is bundled —
 * production never traces the filesystem adapter (and its dynamic fs reads), and
 * dev never bundles the GitHub adapter.
 */
export async function getStore(): Promise<ContentStore> {
  if (!cached) {
    // `process.env.NODE_ENV === "production"` is a build-time constant, so the
    // bundler dead-code-eliminates the dev-only filesystem adapter from
    // production output entirely — it's never traced or shipped.
    if (process.env.NODE_ENV === "production" || usingGitStore()) {
      const { GithubStore } = await import("./github");
      cached = new GithubStore();
    } else {
      const { FsStore } = await import("./fs");
      cached = new FsStore();
    }
  }
  return cached;
}

export * from "./types";
