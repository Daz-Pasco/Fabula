import { getDatabaseEnvironment } from "@fabula/env/database";
import { sql } from "drizzle-orm";
import { fromDrizzle, type Job, PgBoss, type QueueOptions } from "pg-boss";
import type { Transaction } from "./connection";
import { describeFailure } from "./errors";

const schema = "pgboss";

export const documentQueue = "reader-document";
export const failedDocumentQueue = "reader-document-failed";

export interface DocumentJob {
  documentId: string;
}

export type DocumentAttempt = Pick<
  Job<DocumentJob>,
  "id" | "retryCount" | "data"
>;

export type ReaderJobs = PgBoss;

const retentionSeconds = 365 * 24 * 60 * 60;

const documentOptions: QueueOptions & { deadLetter: string } = {
  deadLetter: failedDocumentQueue,
  retryLimit: 3,
  retryDelay: 10,
  retryBackoff: true,
  heartbeatSeconds: 30,
  expireInSeconds: 15 * 60,
  retentionSeconds,
};

const failedOptions: QueueOptions = {
  retryLimit: 1_000,
  retryDelay: 10,
  retryBackoff: true,
  retryDelayMax: 5 * 60,
  retentionSeconds,
};

export async function enqueueDocument(
  transaction: Transaction,
  documentId: string,
) {
  const boss = new PgBoss({
    db: fromDrizzle(transaction, sql),
    schema,
    migrate: false,
    supervise: false,
    schedule: false,
    registerInstance: false,
    openTelemetry: { enabled: false },
  });
  const job: DocumentJob = { documentId };

  try {
    await boss.start();

    if (!(await boss.send(documentQueue, job))) {
      throw new Error("The queue did not take the document");
    }
  } finally {
    await boss.stop({ graceful: false });
  }
}

export async function holdJob(
  boss: ReaderJobs,
  transaction: Transaction,
  attempt: DocumentAttempt,
) {
  const db = fromDrizzle(transaction, sql);
  const { affected } = await boss.touch(documentQueue, attempt, { db });

  return affected === 1;
}

export async function completeJob(
  boss: ReaderJobs,
  transaction: Transaction,
  attempt: DocumentAttempt,
) {
  const db = fromDrizzle(transaction, sql);
  const { affected } = await boss.complete(documentQueue, attempt, null, {
    db,
  });

  return affected === 1;
}

export async function startReaderJobs(): Promise<ReaderJobs> {
  const boss = new PgBoss({
    connectionString: getDatabaseEnvironment().DATABASE_URL,
    max: 4,
    schema,
    schedule: false,
    superviseIntervalSeconds: 15,
    monitorIntervalSeconds: 15,
  });

  boss.on("error", (error) =>
    console.error("reader.jobs", describeFailure(error)),
  );

  try {
    await boss.start();
    await boss.createQueue(failedDocumentQueue);
    await boss.createQueue(documentQueue, { deadLetter: failedDocumentQueue });
    await boss.updateQueue(failedDocumentQueue, failedOptions);
    await boss.updateQueue(documentQueue, documentOptions);
  } catch (error) {
    await boss.stop({ graceful: false });
    throw error;
  }

  return boss;
}

export async function initializeReaderJobs() {
  const boss = await startReaderJobs();

  await boss.stop();
}
