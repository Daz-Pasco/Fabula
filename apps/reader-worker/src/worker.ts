import { setTimeout } from "node:timers/promises";
import { describeFailure } from "@fabula/db/errors";
import {
  type DocumentJob,
  documentQueue,
  failedDocumentQueue,
  type ReaderJobs,
} from "@fabula/db/reader-jobs";
import { removeLeftovers } from "./clean-up";
import { takeStep } from "./documents";
import type { ExtractionLimits } from "./extraction/extract";
import { prepareDocument } from "./prepare-document";

const cleaningInterval = 15 * 60 * 1_000;

async function keepClean(signal: AbortSignal) {
  while (!signal.aborted) {
    try {
      const { texts, originals } = await removeLeftovers();

      if (texts + originals) {
        console.log(`reader.cleaning ${texts} texts, ${originals} originals`);
      }
    } catch (error) {
      console.error("reader.cleaning", describeFailure(error));
    }

    await setTimeout(cleaningInterval, undefined, { signal }).catch(() => {});
  }
}

export async function startWorker(boss: ReaderJobs, limits: ExtractionLimits) {
  const stopping = new AbortController();
  const cleaning = keepClean(stopping.signal);
  let preparing: Promise<void> = Promise.resolve();

  await boss.work<DocumentJob>(documentQueue, async (jobs) => {
    for (const job of jobs) {
      preparing = prepareDocument(boss, job, limits, job.signal);
      await preparing;
    }
  });
  await boss.work<DocumentJob>(failedDocumentQueue, async (jobs) => {
    for (const { data } of jobs) {
      await takeStep(data.documentId, {
        kind: "giveUp",
        failure: "interrupted",
      });
    }
  });

  return async () => {
    stopping.abort();
    await boss.stop({ graceful: false });
    await Promise.allSettled([preparing, cleaning]);
  };
}
