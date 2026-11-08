import type { LibraryEntry } from "@fabula/contracts/library";
import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../platform/failures";
import { toSummary } from "../catalog";
import { type EntryRow, selectEntry } from "./queries";

export function toEntry({
  library_entry: { id, state, rating, revision, updatedAt },
  work_summary: work,
}: EntryRow): LibraryEntry {
  return {
    id,
    state,
    rating,
    revision,
    updatedAt: updatedAt.toISOString(),
    work: toSummary(work),
  };
}

export async function readLibraryEntry(
  transaction: Transaction,
  userId: string,
  id: string,
) {
  const row = await selectEntry(transaction, userId, id);

  if (!row) throw new NotFoundError();

  return toEntry(row);
}
