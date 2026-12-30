import { libraryListInput } from "@fabula/contracts/library";
import { getDatabase, snapshot } from "@fabula/db/connection";
import { listLibrary } from "../../library";
import { defineTool } from "./define-tool";
import { describeBook, forChange, listSize } from "./shared";

export const getMyLibrary = defineTool({
  name: "getMyLibrary",
  description:
    "Read the reader's library: entries with their identifiers and revisions.",
  input: libraryListInput.extend({ pageSize: listSize, forChange }),
  prepare: async (run, { forChange, ...input }) => ({
    forChange,
    page: await getDatabase().transaction(
      (transaction) => listLibrary(transaction, run.actor.id, input),
      snapshot,
    ),
  }),
  unlocks: ({ forChange }) => (forChange ? "proposeLibraryChange" : null),
  apply: async (_transaction, run, { page: { items, total } }) => {
    for (const { id, revision } of items) run.entries.set(id, revision);

    return {
      total,
      items: items.map(({ id, state, rating, revision, work }) => ({
        id,
        state,
        rating,
        revision,
        work: describeBook(work),
      })),
    };
  },
});
