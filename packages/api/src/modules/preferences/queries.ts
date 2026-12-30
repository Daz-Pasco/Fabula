import type { Transaction } from "@fabula/db/connection";
import { favoriteWork, preferences } from "@fabula/db/schema";
import { asc, eq } from "drizzle-orm";
import { workSummaries } from "../catalog";

export async function selectPreferences(
  transaction: Transaction,
  userId: string,
) {
  const [row] = await transaction
    .select()
    .from(preferences)
    .where(eq(preferences.userId, userId));

  return row;
}

export async function selectFavorites(
  transaction: Transaction,
  userId: string,
) {
  const works = workSummaries(transaction);
  const rows = await transaction
    .select()
    .from(favoriteWork)
    .innerJoin(works, eq(works.id, favoriteWork.workId))
    .where(eq(favoriteWork.userId, userId))
    .orderBy(asc(favoriteWork.position));

  return rows.map((row) => row.work_summary);
}

export async function lockRevision(transaction: Transaction, userId: string) {
  await transaction
    .insert(preferences)
    .values({ userId })
    .onConflictDoNothing({ target: preferences.userId });

  const [row] = await transaction
    .select({ revision: preferences.revision })
    .from(preferences)
    .where(eq(preferences.userId, userId))
    .for("update");

  return row?.revision;
}

export async function writePreferences(
  transaction: Transaction,
  userId: string,
  values: { genres: string[]; revision: number },
) {
  await transaction
    .update(preferences)
    .set(values)
    .where(eq(preferences.userId, userId));
}

export async function replaceFavorites(
  transaction: Transaction,
  userId: string,
  workIds: string[],
) {
  await transaction.delete(favoriteWork).where(eq(favoriteWork.userId, userId));

  if (workIds.length) {
    await transaction
      .insert(favoriteWork)
      .values(
        workIds.map((workId, position) => ({ userId, workId, position })),
      );
  }
}
