import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabase } from "@fabula/db/connection";
import {
  type DocumentAttempt,
  type DocumentJob,
  documentQueue,
  enqueueDocument,
  type ReaderJobs,
  startReaderJobs,
} from "@fabula/db/reader-jobs";
import { personalDocument, readerText, user } from "@fabula/db/schema";
import { getReaderEnvironment, originalFile } from "@fabula/env/reader";
import { eq, type SQL, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, expect, vi } from "vitest";
import { startWorker } from "../src/worker";

export const testServer = process.env.FABULA_TEST_DATABASE_URL;

export const limits = { deadline: 60_000, heap: 512 };
export const never = new AbortController().signal;

const migrationsFolder = fileURLToPath(
  new URL("../../../packages/db/src/migrations", import.meta.url),
);

async function onServer(statement: SQL) {
  const server = drizzle(testServer ?? "");

  try {
    await server.execute(statement);
  } finally {
    await server.$client.end();
  }
}

export function useOwnDatabase() {
  const name = `fabula_worker_${randomUUID().replaceAll("-", "")}`;
  const database = sql.identifier(name);

  beforeAll(async () => {
    const root = await mkdtemp(join(tmpdir(), "fabula-worker-"));
    const url = new URL(testServer ?? "");

    url.pathname = `/${name}`;
    vi.stubEnv("DATABASE_URL", url.href);
    vi.stubEnv("FABULA_READER_ROOT", root);
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});

    await onServer(sql`create database ${database}`);
    await mkdir(join(root, "originals"));
    await migrate(getDatabase(), { migrationsFolder });
  }, 60_000);

  afterAll(async () => {
    const { FABULA_READER_ROOT: root } = getReaderEnvironment();

    await getDatabase().$client.end();
    await onServer(sql`drop database if exists ${database} with (force)`);
    await rm(root, { recursive: true, force: true });
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  }, 60_000);
}

export async function withQueue(
  use: (queue: {
    boss: ReaderJobs;
    fetch: () => Promise<DocumentAttempt>;
    work: (chosen?: typeof limits) => Promise<() => Promise<void>>;
  }) => Promise<void>,
) {
  const boss = await startReaderJobs();
  let stop = () => boss.stop({ graceful: false });

  const fetch = async () => {
    const [job] = await boss.fetch<DocumentJob>(documentQueue);

    if (!job) throw new Error("The queue has no job to start");

    return job;
  };
  const work = async (chosen = limits) => {
    stop = await startWorker(boss, chosen);

    return stop;
  };

  try {
    await boss.deleteAllJobs();
    await boss.updateQueue(documentQueue, {
      retryLimit: 1,
      retryDelay: 0,
      retryBackoff: false,
    });
    await use({ boss, fetch, work });
  } finally {
    await stop();
  }
}

export async function addReader() {
  const id = `test-${randomUUID()}`;

  await getDatabase()
    .insert(user)
    .values({ id, name: "Ada", email: `${id}@example.test` });

  return id;
}

export async function upload(file: string | null, userId?: string) {
  const id = randomUUID();
  const reader = userId ?? (await addReader());

  if (file !== null) await writeFile(originalFile(id), file);

  await getDatabase().transaction(async (transaction) => {
    await transaction
      .insert(personalDocument)
      .values({ id, userId: reader, title: "Notes", format: "txt" });
    await enqueueDocument(transaction, id);
  });

  return id;
}

export async function readDocument(id: string) {
  const [document] = await getDatabase()
    .select()
    .from(personalDocument)
    .where(eq(personalDocument.id, id));

  return document;
}

export async function readText(documentId: string) {
  const [text] = await getDatabase()
    .select()
    .from(readerText)
    .where(eq(readerText.documentId, documentId));

  return text;
}

export async function textFolders() {
  const names = await readdir(getReaderEnvironment().FABULA_READER_ROOT);

  return names.filter((name) => name.startsWith("personal-")).sort();
}

const reach = (id: string, states: string[]) =>
  vi.waitFor(
    async () => {
      const document = await readDocument(id);

      expect(states).toContain(document?.state);

      return document;
    },
    { timeout: 50_000, interval: 20 },
  );

export const settled = (id: string) => reach(id, ["ready", "failed"]);
export const inProgress = (id: string) => reach(id, ["processing"]);
