import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { NotFoundError } from "../../platform/failures";
import { worksExist } from "../catalog";
import type { Author } from "./author";
import { toEntry } from "./entry";
import { insertEntry, insertInteractions, selectEntryOfWork } from "./queries";

export async function insertLibraryWork(
  transaction: Transaction,
  { userId, origin }: Author,
  workId: string,
) {
  if (!(await worksExist(transaction, [workId]))) throw new NotFoundError();

  const state = "wishlist";
  const isNew = await insertEntry(transaction, { userId, workId, state });

  if (isNew) {
    await insertInteractions(transaction, [
      { userId, workId, origin, kind: state },
    ]);
  }

  const row = await selectEntryOfWork(transaction, userId, workId);

  if (!row) throw new ConflictError();

  return { entry: toEntry(row), isNew };
}
