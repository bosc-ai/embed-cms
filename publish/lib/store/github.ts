import "server-only";
import { gitBlobSha } from "./gitsha";
import {
  StaleWriteError,
  StoreError,
  type ContentStore,
  type Entry,
  type FileData,
  type WriteResult,
} from "./types";

/**
 * Production content store: the customer's own Git repo via the GitHub Contents
 * API. The server holds ONE fine-grained token (contents R/W, single repo);
 * writers never see it. Each write is a commit whose message carries the writer,
 * so Git history is the audit log and the undo button (spec §3.2, §3.7).
 */
export class GithubStore implements ContentStore {
  private get owner() {
    return req("REPO_OWNER");
  }
  private get repo() {
    return req("REPO_NAME");
  }
  private get branch() {
    return process.env.REPO_BRANCH || "main";
  }
  private get token() {
    return req("REPO_TOKEN");
  }

  private async gh(method: string, apiPath: string, body?: unknown): Promise<Response> {
    return fetch(`https://api.github.com/repos/${this.owner}/${this.repo}${apiPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  }

  async list(dir: string): Promise<Entry[]> {
    const res = await this.gh("GET", `/contents/${encodePath(dir)}?ref=${enc(this.branch)}`);
    if (res.status === 404) return [];
    if (!res.ok) throw await storeError(res, `list ${dir}`);
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .filter((d) => d.type === "file")
      .map((d) => ({ path: d.path as string, sha: d.sha as string }));
  }

  async read(p: string): Promise<FileData | null> {
    const res = await this.gh("GET", `/contents/${encodePath(p)}?ref=${enc(this.branch)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw await storeError(res, `read ${p}`);
    const data = await res.json();
    if (data.encoding === "base64" && typeof data.content === "string") {
      return { content: Buffer.from(data.content, "base64").toString("utf8"), sha: data.sha };
    }
    // Files >1MB come back without inline content; fetch the raw blob.
    if (data.download_url) {
      const raw = await fetch(data.download_url, { cache: "no-store" });
      return { content: await raw.text(), sha: data.sha };
    }
    return null;
  }

  async readBinary(p: string): Promise<Buffer | null> {
    const res = await this.gh("GET", `/contents/${encodePath(p)}?ref=${enc(this.branch)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw await storeError(res, `readBinary ${p}`);
    const data = await res.json();
    if (data.encoding === "base64" && typeof data.content === "string") {
      return Buffer.from(data.content, "base64");
    }
    if (data.download_url) {
      const raw = await fetch(data.download_url, { cache: "no-store" });
      return Buffer.from(await raw.arrayBuffer());
    }
    return null;
  }

  async write(p: string, content: string, message: string, sha?: string): Promise<WriteResult> {
    const res = await this.gh("PUT", `/contents/${encodePath(p)}`, {
      message,
      content: Buffer.from(content, "utf8").toString("base64"),
      branch: this.branch,
      ...(sha ? { sha } : {}),
    });
    // 409/422 on update means the sha we sent is stale.
    if ((res.status === 409 || res.status === 422) && sha) throw new StaleWriteError(p);
    if (!res.ok) throw await storeError(res, `write ${p}`);
    const data = await res.json();
    return { sha: data.content?.sha ?? gitBlobSha(content) };
  }

  async writeBinary(p: string, data: Buffer, message: string): Promise<WriteResult> {
    // Look up an existing sha so re-uploading the same path updates rather than 422s.
    const existing = await this.gh("GET", `/contents/${encodePath(p)}?ref=${enc(this.branch)}`);
    let sha: string | undefined;
    if (existing.ok) sha = (await existing.json()).sha;

    const res = await this.gh("PUT", `/contents/${encodePath(p)}`, {
      message,
      content: data.toString("base64"),
      branch: this.branch,
      ...(sha ? { sha } : {}),
    });
    if (!res.ok) throw await storeError(res, `writeBinary ${p}`);
    const json = await res.json();
    return { sha: json.content?.sha ?? gitBlobSha(data), url: "/" + p.replace(/^\/+/, "") };
  }

  async remove(p: string, message: string, sha: string): Promise<void> {
    const res = await this.gh("DELETE", `/contents/${encodePath(p)}`, {
      message,
      sha,
      branch: this.branch,
    });
    if (res.status === 404) return;
    if (!res.ok) throw await storeError(res, `remove ${p}`);
  }
}

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new StoreError(`${name} is not configured (see SETUP.md).`);
  return v;
}

function enc(s: string): string {
  return encodeURIComponent(s);
}

/** Encode a repo path for the Contents API without escaping the slashes. */
function encodePath(p: string): string {
  return p
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

async function storeError(res: Response, ctx: string): Promise<StoreError> {
  let detail = "";
  try {
    detail = (await res.json())?.message ?? "";
  } catch {
    /* ignore */
  }
  return new StoreError(`GitHub ${ctx} failed (${res.status})${detail ? `: ${detail}` : ""}`, res.status);
}
