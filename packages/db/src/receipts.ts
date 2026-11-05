import { createHash } from "node:crypto";
import { and, eq, inArray, lt } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { z } from "zod";
import type { Transaction } from "./connection";
import { ConflictError } from "./errors";
import { operationReceipt } from "./schema";
import { ago } from "./time";

const retentionDays = 7;

interface OperationIntent {
  operationId: string;
  kind: string;
  input: unknown;
}

interface Operation<Result> extends OperationIntent {
  userId: string;
  result: z.ZodType<Result>;
}

const fingerprintOf = ({ kind, input }: OperationIntent) =>
  createHash("sha256")
    .update(JSON.stringify([kind, input]))
    .digest("hex");

async function deleteOldReceipts(transaction: Transaction, userId: string) {
  const old = transaction
    .select({ operationId: operationReceipt.operationId })
    .from(operationReceipt)
    .where(
      and(
        eq(operationReceipt.userId, userId),
        lt(operationReceipt.createdAt, ago({ days: retentionDays })),
      ),
    )
    .for("update", { skipLocked: true });

  await transaction
    .delete(operationReceipt)
    .where(
      and(
        eq(operationReceipt.userId, userId),
        inArray(operationReceipt.operationId, old),
      ),
    );
}

export async function withReceipt<Result>(
  transaction: Transaction,
  { userId, result, ...intent }: Operation<Result>,
  execute: () => Promise<Result>,
) {
  const { operationId } = intent;
  const fingerprint = fingerprintOf(intent);
  const receipt = and(
    eq(operationReceipt.userId, userId),
    eq(operationReceipt.operationId, operationId),
  );

  const [claimed] = await transaction
    .insert(operationReceipt)
    .values({ userId, operationId, fingerprint })
    .onConflictDoNothing()
    .returning({ operationId: operationReceipt.operationId });

  if (!claimed) {
    const [stored] = await transaction
      .select()
      .from(operationReceipt)
      .where(receipt);

    if (stored?.fingerprint !== fingerprint) {
      throw new ConflictError();
    }

    return result.parse(stored.result);
  }

  const outcome = await execute();

  await transaction
    .update(operationReceipt)
    .set({ result: outcome })
    .where(receipt);
  await deleteOldReceipts(transaction, userId);

  return outcome;
}

export async function renewReceipts(
  transaction: Transaction,
  userId: string,
  intents: readonly OperationIntent[],
) {
  const incoming = alias(operationReceipt, "excluded");

  const batchSize = 1_000;
  for (let start = 0; start < intents.length; start += batchSize) {
    const rows = intents.slice(start, start + batchSize).map((intent) => ({
      userId,
      operationId: intent.operationId,
      fingerprint: fingerprintOf(intent),
    }));
    const renewed = await transaction
      .insert(operationReceipt)
      .values(rows)
      .onConflictDoUpdate({
        target: [operationReceipt.userId, operationReceipt.operationId],
        set: { createdAt: incoming.createdAt },
        setWhere: eq(operationReceipt.fingerprint, incoming.fingerprint),
      });

    if (renewed.rowCount !== rows.length) throw new ConflictError();
  }
}
