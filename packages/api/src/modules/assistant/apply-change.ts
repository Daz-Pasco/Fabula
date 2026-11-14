import type { ProposalSummary } from "@fabula/contracts/assistant";
import type { Transaction } from "@fabula/db/connection";
import type { AssistantChange } from "@fabula/db/schema";
import {
  type Author,
  insertLibraryWork,
  removeLibraryEntry,
  updateLibraryEntry,
} from "../library";
import { updatePreferences } from "../preferences";

type Outcome =
  | { state: "executed" }
  | { state: "already_present"; summary: ProposalSummary };

export async function applyChange(
  transaction: Transaction,
  userId: string,
  change: AssistantChange,
): Promise<Outcome> {
  const author: Author = { userId, origin: "assistant" };

  switch (change.kind) {
    case "add": {
      const { entry, isNew } = await insertLibraryWork(
        transaction,
        author,
        change.workId,
      );

      if (!isNew) {
        const { state, rating, work } = entry;

        return {
          state: "already_present",
          summary: {
            kind: "add",
            title: work.title,
            authors: work.authors,
            state,
            rating,
          },
        };
      }
      break;
    }
    case "update":
      await updateLibraryEntry(transaction, author, change);
      break;
    case "remove":
      await removeLibraryEntry(transaction, author, change);
      break;
    case "preferences":
      await updatePreferences(transaction, userId, change);
      break;
  }

  return { state: "executed" };
}
