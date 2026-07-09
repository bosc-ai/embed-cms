import "server-only";
import { getCollection } from "./config";
import { getStore } from "./store";
import {
  buildFileName,
  contentDir,
  postUrl,
  serializePost,
  slugify,
  todayISO,
  validateFrontmatter,
  type Frontmatter,
} from "./posts";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
export class DuplicateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DuplicateError";
  }
}

export type SaveInput = {
  collection: string;
  frontmatter: Frontmatter;
  body: string;
  /** true = publish (draft:false); false = save as draft (draft:true). */
  publish: boolean;
  /** The existing file being edited, if any (enables update + rename). */
  original?: { collection: string; path: string; sha: string } | null;
};

export type SaveResult = {
  collection: string;
  path: string;
  url: string;
  slug: string;
  sha: string;
  draft: boolean;
};

/**
 * Create, update, or rename a post — each is a single commit, attributed to the
 * writer (spec §3.7). Renames write the new file and delete the old one so URLs
 * never orphan (spec §6.3). A sha mismatch surfaces as a stale-write error so we
 * never silently clobber a concurrent edit (spec §16).
 */
export async function savePost(input: SaveInput, user: string): Promise<SaveResult> {
  const col = getCollection(input.collection);
  if (!col) throw new ValidationError(`Unknown section "${input.collection}".`);

  const fm: Frontmatter = { ...input.frontmatter };
  fm.title = (fm.title || "").trim();
  fm.date = /^\d{4}-\d{2}-\d{2}$/.test(fm.date || "") ? fm.date : todayISO();
  fm.draft = !input.publish;

  const errors = validateFrontmatter(fm);
  if (errors.length) throw new ValidationError(errors.join(" "));

  const slug = fm.slug ? slugify(fm.slug) : slugify(fm.title) || "post";
  fm.slug = undefined; // the filename is the source of truth for the slug — don't duplicate it

  const fileName = buildFileName(fm.date, slug);
  const path = `${contentDir(input.collection)}/${fileName}`;

  const store = await getStore();
  const isEditing = Boolean(input.original);
  const isRename =
    isEditing && (input.original!.path !== path || input.original!.collection !== input.collection);
  const isInPlace = isEditing && !isRename;

  // Stamp dateModified when updating something that already exists.
  if (isEditing) fm.updated = todayISO();

  // Guard against overwriting a different post at the target path (create or rename).
  if (!isInPlace) {
    const clash = await store.read(path);
    if (clash) {
      throw new DuplicateError(`A ${col.title} post with the slug "${slug}" already exists.`);
    }
  }

  const content = serializePost(fm, input.body);
  const verb = input.publish ? "Publish" : "Save draft";
  const message = `${verb} "${fm.title}" via Publish — ${user}`;

  let sha: string;
  if (isInPlace) {
    sha = (await store.write(path, content, message, input.original!.sha)).sha;
  } else {
    sha = (await store.write(path, content, message)).sha;
    if (isRename) {
      await store.remove(input.original!.path, `Remove old path after rename — ${user}`, input.original!.sha);
    }
  }

  return { collection: input.collection, path, url: postUrl(input.collection, slug), slug, sha, draft: fm.draft };
}

export async function deletePost(
  input: { collection: string; path: string; sha: string },
  user: string,
): Promise<void> {
  const store = await getStore();
  await store.remove(input.path, `Delete post via Publish — ${user}`, input.sha);
}
