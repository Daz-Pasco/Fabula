import { libraryEntrySchema } from "@fabula/contracts/library";
import { getDatabase, snapshot } from "@fabula/db/connection";
import { z } from "zod";
import { runOnce, runOperation } from "../../platform/operations";
import { protectedProcedures } from "../../platform/procedures";
import type { Author } from "./author";
import { readLibraryEntry } from "./entry";
import { insertLibraryWork } from "./insert";
import { listLibrary } from "./list";
import { selectMemberWorkIds } from "./queries";
import { removeLibraryEntry } from "./remove";
import { updateLibraryEntry } from "./update";

const { library } = protectedProcedures;

const reader = (actor: { id: string }): Author => ({
  userId: actor.id,
  origin: "reader",
});

export const libraryRouter = {
  list: library.list.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => listLibrary(transaction, actor.id, input),
      snapshot,
    ),
  ),
  detail: library.detail.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readLibraryEntry(transaction, actor.id, input.id),
      snapshot,
    ),
  ),
  membership: library.membership.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) =>
        selectMemberWorkIds(transaction, actor.id, input.workIds),
      snapshot,
    ),
  ),
  add: library.add.handler(({ input, path, context: { actor } }) =>
    getDatabase().transaction(async (transaction) => {
      const { id } = await runOnce(
        transaction,
        { actor, path, input, result: libraryEntrySchema },
        async () => {
          const { entry } = await insertLibraryWork(
            transaction,
            reader(actor),
            input.workId,
          );
          return entry;
        },
      );

      return readLibraryEntry(transaction, actor.id, id);
    }),
  ),
  update: library.update.handler(({ input, path, context: { actor } }) =>
    runOperation(
      { actor, path, input, result: libraryEntrySchema },
      (transaction) => updateLibraryEntry(transaction, reader(actor), input),
    ),
  ),
  remove: library.remove.handler(({ input, path, context: { actor } }) =>
    runOperation(
      { actor, path, input, result: z.null() },
      async (transaction) => {
        await removeLibraryEntry(transaction, reader(actor), input);
        return null;
      },
    ),
  ),
};
