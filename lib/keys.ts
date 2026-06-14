import { randomBytes } from "crypto";

/** Generate a public embed key, e.g. "pub_a1b2c3...". Safe to expose publicly. */
export function generatePublicKey(): string {
  return "pub_" + randomBytes(16).toString("hex");
}

/** Turn a title into a URL-safe slug. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
