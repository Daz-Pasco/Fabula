import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { coverWidths } from "@fabula/contracts/catalog";
import { edition } from "@fabula/db/schema";
import { catalogFiles } from "@fabula/env/catalog";
import { loadEnvironmentFile } from "@fabula/env/load";
import { coverFile } from "@fabula/env/reader";
import { writeWhole } from "@fabula/prepare/write-text";
import sharp from "sharp";
import { readVerified } from "./files";
import { lockImport } from "./lock";

loadEnvironmentFile();

const { database, release } = await lockImport();
const editions = await database
  .select({ id: edition.id, coverSha256: edition.coverSha256 })
  .from(edition)
  .orderBy(edition.id);

let written = 0;

async function usableCover(path: string, width: number) {
  try {
    const image = sharp(path);
    const metadata = await image.metadata();

    if (metadata.format !== "webp" || metadata.width !== width) return false;

    await image.stats();
    return true;
  } catch {
    return false;
  }
}

async function prepareCover({ id, coverSha256 }: (typeof editions)[number]) {
  const files = await Promise.all(
    coverWidths.map(async (width) => {
      const path = coverFile(id, width);
      return { width, path, ready: await usableCover(path, width) };
    }),
  );
  const missing = files.filter(({ ready }) => !ready);

  if (!missing.length) return;

  const original = await readVerified(catalogFiles(id).cover, coverSha256);

  if (!original)
    throw new Error("Its cover is missing: import the catalog first");

  await Promise.all(
    missing.map(async ({ width, path }) => {
      const cover = await sharp(original)
        .resize({ width })
        .webp({ quality: 75, effort: 6 })
        .toBuffer();

      await mkdir(dirname(path), { recursive: true });
      await writeWhole(path, cover);
    }),
  );
  written += missing.length;
}

for (const entry of editions) {
  try {
    await prepareCover(entry);
  } catch (cause) {
    throw new Error(`The cover of ${entry.id} is not ready`, { cause });
  }
}

await release();

console.log(`${editions.length} covers ready, ${written} files written.`);
