import type { NoteUpdate } from "@fabula/contracts/reader";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { nextRevision } from "@fabula/db/revision";
import type { OperationRequest } from "../../platform/operations";
import { holdBookmark, saveBookmark } from "./bookmarks";
import { writeNote } from "./queries/bookmarks";

export async function editBookmarkNote(
  transaction: Transaction,
  request: OperationRequest & { input: NoteUpdate },
) {
  const { id, expectedRevision, note } = request.input;
  const saved = await saveBookmark(transaction, request, async () => {
    const bookmark = await holdBookmark(transaction, request.actor.id, id);

    await writeNote(transaction, id, {
      note: note || null,
      revision: nextRevision(bookmark.revision, expectedRevision),
    });

    return { id };
  });

  if (saved.revision !== expectedRevision + 1) throw new ConflictError();

  return saved;
}
