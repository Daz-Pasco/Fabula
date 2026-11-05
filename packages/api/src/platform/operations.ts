import { getDatabase, type Transaction } from "@fabula/db/connection";
import { withReceipt } from "@fabula/db/receipts";
import type { z } from "zod";

export interface OperationRequest {
  actor: { id: string };
  path: readonly string[];
  input: { operationId: string };
}

interface Operation<Result> extends OperationRequest {
  result: z.ZodType<Result>;
}

export function runOperation<Result>(
  operation: Operation<Result>,
  change: (transaction: Transaction) => Promise<Result>,
) {
  return getDatabase().transaction((transaction) =>
    runOnce(transaction, operation, change),
  );
}

export function runOnce<Result>(
  transaction: Transaction,
  { actor, path, input, result }: Operation<Result>,
  change: (transaction: Transaction) => Promise<Result>,
) {
  return withReceipt(
    transaction,
    {
      userId: actor.id,
      operationId: input.operationId,
      kind: path.join("."),
      input,
      result,
    },
    () => change(transaction),
  );
}
