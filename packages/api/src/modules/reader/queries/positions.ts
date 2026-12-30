import type { TextPoint } from "@fabula/contracts/reader/text";
import type { Transaction } from "@fabula/db/connection";
import { readingPosition } from "@fabula/db/schema";
import { now } from "@fabula/db/time";
import { and, eq } from "drizzle-orm";

const positionOf = (userId: string, textId: string) =>
  and(eq(readingPosition.userId, userId), eq(readingPosition.textId, textId));

export type PositionRow = typeof readingPosition.$inferSelect;

export async function selectPosition(
  transaction: Transaction,
  userId: string,
  textId: string,
): Promise<PositionRow | undefined> {
  const [row] = await transaction
    .select()
    .from(readingPosition)
    .where(positionOf(userId, textId));

  return row;
}

export async function lockPosition(
  transaction: Transaction,
  userId: string,
  textId: string,
): Promise<PositionRow | undefined> {
  const [row] = await transaction
    .select()
    .from(readingPosition)
    .where(positionOf(userId, textId))
    .for("update");

  return row;
}

type Place = TextPoint & { progress: number };

export async function insertPosition(
  transaction: Transaction,
  position: Place & { userId: string; textId: string },
): Promise<PositionRow | undefined> {
  const [row] = await transaction
    .insert(readingPosition)
    .values(position)
    .onConflictDoNothing({
      target: [readingPosition.userId, readingPosition.textId],
    })
    .returning();

  return row;
}

export async function writePosition(
  transaction: Transaction,
  userId: string,
  textId: string,
  values: Place & { revision: number },
): Promise<PositionRow> {
  const [row] = await transaction
    .update(readingPosition)
    .set({ ...values, savedAt: now })
    .where(positionOf(userId, textId))
    .returning();

  if (!row) throw new Error("The position was not saved");

  return row;
}
