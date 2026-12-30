import {
  type Bookmark,
  bookmarkSchema,
} from "@fabula/contracts/reader/reading";
import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../platform/failures";
import { type OperationRequest, runOnce } from "../../platform/operations";
import { openText } from "./open-text";
import {
  type BookmarkRow,
  lockBookmark,
  selectBookmark,
  selectBookmarks,
} from "./queries/bookmarks";

function toBookmark({
  id,
  section,
  start,
  end,
  quote,
  note,
  revision,
  createdAt,
}: BookmarkRow): Bookmark {
  return {
    id,
    range: { section, start, end },
    quote,
    note,
    revision,
    createdAt: createdAt.toISOString(),
  };
}

export async function listBookmarks(
  transaction: Transaction,
  userId: string,
  textId: string,
) {
  const text = await openText(transaction, userId, textId);

  return (await selectBookmarks(transaction, userId, text.id)).map(toBookmark);
}

async function requireAccess(
  transaction: Transaction,
  userId: string,
  row: BookmarkRow | undefined,
) {
  if (!row) throw new NotFoundError();

  await openText(transaction, userId, row.textId);

  return row;
}

async function readBookmark(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const row = await selectBookmark(transaction, userId, id);

  return toBookmark(await requireAccess(transaction, userId, row));
}

export async function saveBookmark(
  transaction: Transaction,
  request: OperationRequest,
  save: () => Promise<{ id: string }>,
) {
  const { id } = await runOnce(
    transaction,
    { ...request, result: bookmarkSchema.pick({ id: true }) },
    async () => ({ id: (await save()).id }),
  );

  return readBookmark(transaction, request.actor.id, id);
}

export async function holdBookmark(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const row = await lockBookmark(transaction, userId, id);

  return requireAccess(transaction, userId, row);
}
