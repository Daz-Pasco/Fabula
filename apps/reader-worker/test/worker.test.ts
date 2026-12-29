import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { getDatabase } from "@fabula/db/connection";
import {
  type DocumentJob,
  documentQueue,
  enqueueDocument,
  initializeReaderJobs,
} from "@fabula/db/reader-jobs";
import { personalDocument, user } from "@fabula/db/schema";
import { textFiles, textFolder } from "@fabula/env/reader";
import { eq, sql } from "drizzle-orm";
import { describe, expect, test, vi } from "vitest";
import { removeLeftovers } from "../src/clean-up";
import { claimDocument } from "../src/documents";
import { prepareDocument } from "../src/prepare-document";
import {
  addReader,
  inProgress,
  limits,
  never,
  readDocument,
  readText,
  settled,
  testServer,
  textFolders,
  upload,
  useOwnDatabase,
  withQueue,
} from "./support";

describe.skipIf(!testServer)("the queue of the documents", () => {
  useOwnDatabase();

  test("an upload is saved with its job or not at all", async () => {
    const reader = await addReader();
    const saved = () =>
      getDatabase().$count(
        personalDocument,
        eq(personalDocument.userId, reader),
      );

    await expect(upload("Words", reader)).rejects.toThrow();
    expect(await saved()).toBe(0);

    await initializeReaderJobs();
    await initializeReaderJobs();
    await withQueue(async ({ boss }) => {
      await expect(
        getDatabase().transaction(async (transaction) => {
          await enqueueDocument(transaction, randomUUID());
          throw new Error("The receipt was not saved");
        }),
      ).rejects.toThrow("The receipt was not saved");
      expect(await boss.fetch(documentQueue)).toEqual([]);

      const id = await upload("Words", reader);

      expect(await saved()).toBe(1);
      expect(await boss.fetch<DocumentJob>(documentQueue)).toMatchObject([
        { data: { documentId: id } },
      ]);
    });
  }, 90_000);

  test("a file becomes a text, or says why it cannot", async () => {
    await withQueue(async ({ boss, work }) => {
      const readable = await upload("Perché 😀\n\nThe end.");
      const blank = await upload(" \n ");
      await work();

      expect(await settled(readable)).toMatchObject({
        state: "ready",
        attemptId: null,
        failure: null,
      });
      expect(await settled(blank)).toMatchObject({
        state: "failed",
        attemptId: null,
        failure: "no-text",
      });

      const text = await readText(readable);
      const files = textFiles(
        join(textFolder(text?.id ?? ""), text?.digest ?? ""),
      );

      expect(await readFile(files.section(0), "utf8")).toContain("Perché 😀");
      await vi.waitFor(async () =>
        expect(await textFolders()).toEqual([text?.id]),
      );
      const [job] = await boss.findJobs<DocumentJob>(documentQueue, {
        data: { documentId: readable },
      });

      expect(job?.state).toBe("completed");
      if (job) await prepareDocument(boss, job, limits, never);
      expect(await readText(readable)).toEqual(text);
    });
  }, 90_000);

  test("a document too heavy to prepare is not tried again", async () => {
    await withQueue(async ({ boss, work }) => {
      const id = await upload("Words");
      await work({ ...limits, deadline: 1 });

      expect(await settled(id)).toMatchObject({
        state: "failed",
        attemptId: null,
        failure: "too-heavy",
      });
      await vi.waitFor(async () =>
        expect(
          await boss.findJobs<DocumentJob>(documentQueue, {
            data: { documentId: id },
          }),
        ).toMatchObject([{ state: "completed", retryCount: 0 }]),
      );
    });
  }, 90_000);

  test("the job of a dead worker goes to the next one", async () => {
    await withQueue(async ({ boss, fetch, work }) => {
      const id = await upload("Words");
      const job = await fetch();
      const attemptId = randomUUID();

      await claimDocument(boss, job, attemptId);
      await mkdir(textFolder(`personal-${attemptId}`));
      await getDatabase().execute(sql`
        update pgboss.job set heartbeat_on = now() - interval '1 hour'
        where id = ${job.id}
      `);
      await getDatabase().execute(sql`
        update pgboss.queue set monitor_claim_on = null, monitor_on = null
      `);

      await work();
      await boss.supervise(documentQueue);

      expect(await settled(id)).toMatchObject({ state: "ready" });
      await removeLeftovers();
      expect(await textFolders()).not.toContain(`personal-${attemptId}`);
    });
  }, 90_000);

  test("a document deleted meanwhile does not come back", async () => {
    await withQueue(async ({ boss, fetch }) => {
      const reader = await addReader();
      const id = await upload("Words", reader);
      const before = await textFolders();
      const attempt = prepareDocument(boss, await fetch(), limits, never);

      await inProgress(id);
      await getDatabase().delete(user).where(eq(user.id, reader));
      await attempt;

      expect(await readText(id)).toBeUndefined();
      expect(await textFolders()).toEqual(before);
    });
  }, 90_000);

  test("of two attempts only the last publishes", async () => {
    await withQueue(async ({ boss, fetch }) => {
      const id = await upload("Words");
      const before = await textFolders();
      const job = await fetch();
      const first = prepareDocument(boss, job, limits, never);

      await inProgress(id);
      await boss.fail(documentQueue, job);
      await Promise.all([
        first,
        prepareDocument(boss, await fetch(), limits, never),
      ]);

      const text = await readText(id);

      expect(await readDocument(id)).toMatchObject({ state: "ready" });
      expect(await textFolders()).toEqual([...before, text?.id ?? ""].sort());
    });
  }, 90_000);
});
