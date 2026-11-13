import type { BookmarkRemoval } from "@fabula/contracts/reader";
import type { Transaction } from "@fabula/db/connection";
import { nextRevision } from "@fabula/db/revision";
import { holdBookmark } from "./bookmarks";
import { deleteBookmark } from "./queries/bookmarks";

export async function removeBookmark(
  transaction: Transaction,
  userId: string,
  { id, expectedRevision }: BookmarkRemoval,
) {
  const bookmark = await holdBookmark(transaction, userId, id);

  nextRevision(bookmark.revision, expectedRevision);

  await deleteBookmark(transaction, id);
}
