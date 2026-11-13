import type { BookmarkCreation } from "@fabula/contracts/reader";
import { bookmarksPerText, quoteLength } from "@fabula/contracts/reader/limits";
import { hasRange } from "@fabula/contracts/reader/outline";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { NotFoundError } from "../../platform/failures";
import { lockReader } from "../../platform/lock-reader";
import { holdText } from "./open-text";
import { countBookmarks, insertBookmark } from "./queries/bookmarks";
import { readSectionText } from "./text-store";

const halves = /^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/g;

export async function createBookmark(
  transaction: Transaction,
  userId: string,
  { textId, digest, range }: BookmarkCreation,
) {
  const text = await holdText(transaction, userId, textId, digest);

  if (!hasRange(text.outline, range)) throw new NotFoundError();

  await lockReader(transaction, userId);

  if ((await countBookmarks(transaction, userId, textId)) >= bookmarksPerText) {
    throw new ConflictError();
  }

  const content = await readSectionText(text, range.section);
  const quote = content
    .slice(range.start, Math.min(range.end, range.start + quoteLength))
    .replace(halves, "");

  return insertBookmark(transaction, { userId, textId, ...range, quote });
}
