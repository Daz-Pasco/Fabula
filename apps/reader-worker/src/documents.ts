import { getDatabase, type Transaction } from "@fabula/db/connection";
import {
  completeJob,
  type DocumentAttempt,
  holdJob,
  type ReaderJobs,
} from "@fabula/db/reader-jobs";
import { personalDocument } from "@fabula/db/schema";
import { publishText } from "@fabula/prepare/publish-text";
import { eq } from "drizzle-orm";
import type { ExtractionResult } from "./extraction/result";
import { advance, type Step } from "./preparation";
import { textIdOf } from "./text-id";

type SettledResult = Exclude<ExtractionResult, { kind: "broken" }>;

async function take(transaction: Transaction, documentId: string, step: Step) {
  const [current] = await transaction
    .select({
      state: personalDocument.state,
      attemptId: personalDocument.attemptId,
      format: personalDocument.format,
    })
    .from(personalDocument)
    .where(eq(personalDocument.id, documentId))
    .for("update");
  const next = current && advance(current, step);

  if (!next) return;

  await transaction
    .update(personalDocument)
    .set(next)
    .where(eq(personalDocument.id, documentId));

  return { format: current.format };
}

export function takeStep(documentId: string, step: Step) {
  return getDatabase().transaction((transaction) =>
    take(transaction, documentId, step),
  );
}

export function claimDocument(
  boss: ReaderJobs,
  attempt: DocumentAttempt,
  attemptId: string,
) {
  return getDatabase().transaction(async (transaction) => {
    if (!(await holdJob(boss, transaction, attempt))) return;

    return take(transaction, attempt.data.documentId, {
      kind: "claim",
      attemptId,
    });
  });
}

export function settleDocument(
  boss: ReaderJobs,
  attempt: DocumentAttempt,
  attemptId: string,
  result: SettledResult,
) {
  const { documentId } = attempt.data;

  return getDatabase().transaction(async (transaction) => {
    if (!(await completeJob(boss, transaction, attempt))) return false;

    if (result.kind === "unreadable") {
      const { failure } = result;
      const step = { kind: "refuse", attemptId, failure } as const;

      return Boolean(await take(transaction, documentId, step));
    }

    const step = { kind: "publish", attemptId } as const;

    if (!(await take(transaction, documentId, step))) return false;

    const { title, author, cover } = result.card;

    await transaction
      .update(personalDocument)
      .set({ ...(title && { title }), author, cover })
      .where(eq(personalDocument.id, documentId));

    await publishText(
      transaction,
      { documentId },
      textIdOf(attemptId),
      result.files,
    );

    return true;
  });
}
