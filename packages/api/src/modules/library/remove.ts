import type { LibraryRemoval } from "@fabula/contracts/library";
import type { Transaction } from "@fabula/db/connection";
import { nextRevision } from "@fabula/db/revision";
import { NotFoundError } from "../../platform/failures";
import type { Author } from "./author";
import { deleteEntry, insertInteractions, lockEntry } from "./queries";

export async function removeLibraryEntry(
  transaction: Transaction,
  { userId, origin }: Author,
  { id, expectedRevision }: LibraryRemoval,
) {
  const entry = await lockEntry(transaction, userId, id);

  if (!entry) throw new NotFoundError();

  nextRevision(entry.revision, expectedRevision);

  await deleteEntry(transaction, id);
  await insertInteractions(transaction, [
    { userId, workId: entry.workId, origin, kind: "removed" },
  ]);
}
