import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { catalogFiles } from "@fabula/env/catalog";
import { readCover } from "@fabula/epub/cover";
import { writeWhole } from "@fabula/prepare/write-text";
import { download } from "./download";
import type { CatalogEntry } from "./manifest";

function matches(file: Buffer, digest: string) {
  return createHash("sha256").update(file).digest("hex") === digest;
}

export async function readVerified(path: string, digest: string) {
  const file = await readFile(path).catch(() => null);

  return file && matches(file, digest) ? file : null;
}

function verified(file: Buffer, digest: string, name: string) {
  if (!matches(file, digest)) {
    throw new Error(`The ${name} is not the one in the manifest`);
  }

  return file;
}

export async function prepareFiles(entry: CatalogEntry) {
  const paths = catalogFiles(entry.id);
  const stored = await readVerified(paths.epub, entry.sha256);
  const epub =
    stored ?? verified(await download(entry.downloadUrl), entry.sha256, "EPUB");

  if (!stored) await writeWhole(paths.epub, epub);

  if (!(await readVerified(paths.cover, entry.coverSha256))) {
    const cover = verified(readCover(epub), entry.coverSha256, "cover");
    await writeWhole(paths.cover, cover);
  }

  return !stored;
}
