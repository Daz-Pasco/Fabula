import type { Dirent } from "node:fs";
import { readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { getDatabase } from "@fabula/db/connection";
import { personalDocument, readerText } from "@fabula/db/schema";
import {
  getReaderEnvironment,
  isUploadFolder,
  originalFile,
  originalsFolder,
  textFolder,
} from "@fabula/env/reader";
import { and, eq, sql } from "drizzle-orm";
import { attemptOf, isOriginal, textIdOf } from "./text-id";

const uploadTime = 60 * 60 * 1_000;

async function namesIn(folder: string, wanted: (entry: Dirent) => boolean) {
  try {
    const entries = await readdir(folder, { withFileTypes: true });

    return entries.filter(wanted).map(({ name }) => name);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

async function removeAll(paths: string[]) {
  const outcomes = await Promise.allSettled(
    paths.map((path) => rm(path, { recursive: true, force: true })),
  );

  return outcomes.filter(({ status }) => status === "fulfilled").length;
}

const anyOf = (ids: string[]) => sql`any(${sql.param(ids)})`;

export async function removeUnusedTexts(textIds: string[]) {
  const attempts = textIds.flatMap((id) => attemptOf(id) ?? []);
  if (!attempts.length) return 0;

  const db = getDatabase();
  const processing = db
    .select({ id: sql<string>`${personalDocument.attemptId}::text` })
    .from(personalDocument)
    .where(
      and(
        eq(personalDocument.state, "processing"),
        eq(personalDocument.attemptId, anyOf(attempts)),
      ),
    );
  const published = db
    .select({ id: readerText.id })
    .from(readerText)
    .where(eq(readerText.id, anyOf(attempts.map(textIdOf))));

  const rows = await processing.unionAll(published);
  const used = new Set(rows.map(({ id }) => attemptOf(id) ?? id));
  const unused = attempts.filter((id) => !used.has(id));

  return removeAll(unused.map((id) => textFolder(textIdOf(id))));
}

async function isSettled(path: string) {
  const file = await stat(path).catch(() => null);

  return file !== null && file.mtimeMs < Date.now() - uploadTime;
}

async function removeUnusedOriginals() {
  const names = await namesIn(
    originalsFolder(),
    (entry) => entry.isFile() && isOriginal(entry.name),
  );
  const settled: string[] = [];

  for (const name of names) {
    if (await isSettled(originalFile(name))) settled.push(name);
  }

  if (!settled.length) return 0;

  const documents = await getDatabase()
    .select({ id: personalDocument.id })
    .from(personalDocument)
    .where(eq(personalDocument.id, anyOf(settled)));
  const used = new Set(documents.map(({ id }) => id));

  return removeAll(settled.filter((id) => !used.has(id)).map(originalFile));
}

async function removeUnusedUploads() {
  const names = await namesIn(
    originalsFolder(),
    (entry) => entry.isDirectory() && isUploadFolder(entry.name),
  );
  const unused: string[] = [];

  for (const name of names) {
    const folder = join(originalsFolder(), name);
    const files = await namesIn(folder, () => true);
    const settled = await Promise.all(
      [folder, ...files.map((file) => join(folder, file))].map(isSettled),
    );

    if (settled.every(Boolean)) unused.push(folder);
  }

  return removeAll(unused);
}

export async function removeLeftovers() {
  const texts = await namesIn(
    getReaderEnvironment().FABULA_READER_ROOT,
    (entry) => entry.isDirectory() && attemptOf(entry.name) !== undefined,
  );

  return {
    texts: await removeUnusedTexts(texts),
    originals: (await removeUnusedOriginals()) + (await removeUnusedUploads()),
  };
}
