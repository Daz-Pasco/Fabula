import type { Transaction } from "@fabula/db/connection";
import { assistantMessage } from "@fabula/db/schema";
import { ago, countAfter } from "@fabula/db/time";
import { and, count, eq, gt, lt } from "drizzle-orm";

export async function countMessages(transaction: Transaction, userId: string) {
  const [use] = await transaction
    .select({
      lastMinute: countAfter(assistantMessage.sentAt, ago({ minutes: 1 })),
      lastDay: count(),
    })
    .from(assistantMessage)
    .where(
      and(
        eq(assistantMessage.userId, userId),
        gt(assistantMessage.sentAt, ago({ hours: 24 })),
      ),
    );

  return use ?? { lastMinute: 0, lastDay: 0 };
}

export async function insertMessage(transaction: Transaction, userId: string) {
  await transaction.insert(assistantMessage).values({ userId });
}

export async function clearOldMessages(
  transaction: Transaction,
  userId: string,
) {
  await transaction
    .delete(assistantMessage)
    .where(
      and(
        eq(assistantMessage.userId, userId),
        lt(assistantMessage.sentAt, ago({ hours: 24 })),
      ),
    );
}
