import type { Transaction } from "@fabula/db/connection";
import { renewReceipts, withReceipt } from "@fabula/db/receipts";
import { z } from "zod";

const toIntent = (runId: string) => ({
  operationId: runId,
  kind: "assistant.message",
  input: { operationId: runId },
});

export async function claimMessage(
  transaction: Transaction,
  userId: string,
  runId: string,
): Promise<boolean> {
  let isNew = false;

  await withReceipt(
    transaction,
    { ...toIntent(runId), userId, result: z.null() },
    async () => {
      isNew = true;
      return null;
    },
  );

  return isNew;
}

export function claimClearedMessages(
  transaction: Transaction,
  userId: string,
  runIds: ReadonlySet<string>,
) {
  return renewReceipts(transaction, userId, [...runIds].map(toIntent));
}
