import type { Transaction } from "@fabula/db/connection";
import { readerQuestion } from "@fabula/db/schema";
import { ago, countAfter } from "@fabula/db/time";
import { and, count, eq, lt } from "drizzle-orm";

export async function clearOldQuestions(
  transaction: Transaction,
  userId: string,
) {
  await transaction
    .delete(readerQuestion)
    .where(
      and(
        eq(readerQuestion.userId, userId),
        lt(readerQuestion.askedAt, ago({ hours: 24 })),
      ),
    );
}

export async function countQuestions(transaction: Transaction, userId: string) {
  const [asked] = await transaction
    .select({
      lastDay: count(),
      lastMinute: countAfter(readerQuestion.askedAt, ago({ minutes: 1 })),
    })
    .from(readerQuestion)
    .where(eq(readerQuestion.userId, userId));

  return asked ?? { lastDay: 0, lastMinute: 0 };
}

export async function insertQuestion(transaction: Transaction, userId: string) {
  await transaction.insert(readerQuestion).values({ userId });
}
