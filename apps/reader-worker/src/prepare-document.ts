import { randomUUID } from "node:crypto";
import { describeFailure } from "@fabula/db/errors";
import type { DocumentAttempt, ReaderJobs } from "@fabula/db/reader-jobs";
import { removeUnusedTexts } from "./clean-up";
import { claimDocument, settleDocument, takeStep } from "./documents";
import { type ExtractionLimits, extractText } from "./extraction/extract";
import { textIdOf } from "./text-id";

async function prepare(
  boss: ReaderJobs,
  attempt: DocumentAttempt,
  attemptId: string,
  limits: ExtractionLimits,
  signal: AbortSignal,
) {
  const claimed = await claimDocument(boss, attempt, attemptId);

  if (!claimed) return "skipped";

  const result = await extractText(
    {
      documentId: attempt.data.documentId,
      format: claimed.format,
      textId: textIdOf(attemptId),
    },
    limits,
    signal,
  );

  if (result.kind === "broken") {
    console.error("reader.extraction", result.detail);
    throw new Error("The extraction broke");
  }

  return (await settleDocument(boss, attempt, attemptId, result))
    ? result.kind
    : "superseded";
}

export async function prepareDocument(
  boss: ReaderJobs,
  attempt: DocumentAttempt,
  limits: ExtractionLimits,
  signal: AbortSignal,
) {
  const { documentId } = attempt.data;
  const attemptId = randomUUID();
  const start = performance.now();
  const report = (outcome: string) =>
    console.log(
      `reader.document ${documentId} ${outcome} ${Math.round(performance.now() - start)}ms`,
    );

  try {
    report(await prepare(boss, attempt, attemptId, limits, signal));
  } catch (error) {
    report(`failed\n${describeFailure(error)}`);
    await takeStep(documentId, { kind: "release", attemptId }).catch(() => {});

    throw new Error("The preparation was interrupted");
  } finally {
    await removeUnusedTexts([textIdOf(attemptId)]).catch(() => {});
  }
}
