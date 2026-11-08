import type { LibraryUpdate } from "@fabula/contracts/library";
import type { Transaction } from "@fabula/db/connection";
import { nextRevision } from "@fabula/db/revision";
import { NotFoundError } from "../../platform/failures";
import type { Author } from "./author";
import { readLibraryEntry } from "./entry";
import { insertInteractions, lockEntry, writeEntry } from "./queries";

export async function updateLibraryEntry(
  transaction: Transaction,
  { userId, origin }: Author,
  { id, expectedRevision, state, rating }: LibraryUpdate,
) {
  const entry = await lockEntry(transaction, userId, id);

  if (!entry) throw new NotFoundError();

  const revision = nextRevision(entry.revision, expectedRevision);
  const signal = { userId, workId: entry.workId, origin };
  const signals = [
    ...(state === entry.state ? [] : [{ ...signal, kind: state }]),
    ...(rating === entry.rating
      ? []
      : [{ ...signal, kind: "rating" as const, value: rating }]),
  ];

  if (signals.length) {
    await writeEntry(transaction, id, { state, rating, revision });
    await insertInteractions(transaction, signals);
  }

  return readLibraryEntry(transaction, userId, id);
}
