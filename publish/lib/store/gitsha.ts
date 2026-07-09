import { createHash } from "crypto";

/**
 * The git blob object id for a file's contents: sha1("blob <len>\0<bytes>").
 * Computing it identically in both adapters means the FS dev store and the
 * GitHub prod store hand out the same concurrency token for the same content.
 */
export function gitBlobSha(data: Buffer | string): string {
  const buf = typeof data === "string" ? Buffer.from(data, "utf8") : data;
  const header = `blob ${buf.length}\0`;
  return createHash("sha1").update(header).update(buf).digest("hex");
}
