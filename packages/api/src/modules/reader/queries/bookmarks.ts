import type { Transaction } from "@fabula/db/connection";
import { bookmark } from "@fabula/db/schema";
import { and, desc, eq } from "drizzle-orm";

export type BookmarkRow = typeof bookmark.$inferSelect;

const ownedBookmark = (userId: string, id: string) =>
  and(eq(bookmark.userId, userId), eq(bookmark.id, id));

const bookmarksIn = (userId: string, textId: string) =>
  and(eq(bookmark.userId, userId), eq(bookmark.textId, textId));

export function countBookmarks(
  transaction: Transaction,
  userId: string,
  textId: string,
) {
  return transaction.$count(bookmark, bookmarksIn(userId, textId));
}

export function selectBookmarks(
  transaction: Transaction,
  userId: string,
  textId: string,
) {
  return transaction
    .select()
    .from(bookmark)
    .where(bookmarksIn(userId, textId))
    .orderBy(desc(bookmark.createdAt), bookmark.id);
}

export async function selectBookmark(
  transaction: Transaction,
  userId: string,
  id: string,
): Promise<BookmarkRow | undefined> {
  const [row] = await transaction
    .select()
    .from(bookmark)
    .where(ownedBookmark(userId, id));

  return row;
}

export async function lockBookmark(
  transaction: Transaction,
  userId: string,
  id: string,
): Promise<BookmarkRow | undefined> {
  const [row] = await transaction
    .select()
    .from(bookmark)
    .where(ownedBookmark(userId, id))
    .for("update");

  return row;
}

export async function insertBookmark(
  transaction: Transaction,
  values: typeof bookmark.$inferInsert,
): Promise<BookmarkRow> {
  const [row] = await transaction.insert(bookmark).values(values).returning();

  if (!row) throw new Error("The bookmark was not saved");

  return row;
}

export async function writeNote(
  transaction: Transaction,
  id: string,
  values: Pick<BookmarkRow, "note" | "revision">,
) {
  await transaction.update(bookmark).set(values).where(eq(bookmark.id, id));
}

export async function deleteBookmark(transaction: Transaction, id: string) {
  await transaction.delete(bookmark).where(eq(bookmark.id, id));
}
