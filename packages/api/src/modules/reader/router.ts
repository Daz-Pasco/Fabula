import { positionSchema } from "@fabula/contracts/reader/reading";
import { getDatabase, snapshot } from "@fabula/db/connection";
import { z } from "zod";
import { runOnce, runOperation } from "../../platform/operations";
import { protectedProcedures } from "../../platform/procedures";
import { listBookmarks, saveBookmark } from "./bookmarks";
import { admitQuestion } from "./companion/admit-question";
import { askReader } from "./companion/ask-reader";
import { createBookmark } from "./create-bookmark";
import { documentsRouter } from "./documents/router";
import { editBookmarkNote } from "./edit-bookmark-note";
import { listRecent } from "./list-recent";
import { openText, openVersion } from "./open-text";
import { readPosition } from "./position";
import { selectReadyTexts } from "./queries/texts";
import { readSection } from "./read-section";
import { removeBookmark } from "./remove-bookmark";
import { runLatest } from "./run-latest";
import { savePosition } from "./save-position";
import { searchText } from "./search-text";
import { readSettings, saveSettings } from "./settings";
import { speak } from "./speak";

const { reader } = protectedProcedures;

export const readerRouter = {
  documents: documentsRouter,
  available: reader.available.handler(({ input }) =>
    getDatabase().transaction(
      (transaction) => selectReadyTexts(transaction, input.editionIds),
      snapshot,
    ),
  ),
  recent: reader.recent.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => listRecent(transaction, actor.id, input),
      snapshot,
    ),
  ),
  text: reader.text.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => openText(transaction, actor.id, input.textId),
      snapshot,
    ),
  ),
  section: reader.section.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readSection(transaction, actor.id, input),
      snapshot,
    ),
  ),
  search: reader.search.handler(
    ({ input, signal: request, context: { actor } }) =>
      runLatest(
        { kind: "search", readerId: actor.id, request },
        async (signal) => {
          const text = await getDatabase().transaction(
            (transaction) =>
              openVersion(transaction, actor.id, input.textId, input.digest),
            snapshot,
          );

          return searchText(text, input.query, signal);
        },
      ),
  ),
  position: reader.position.handler(({ input, context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readPosition(transaction, actor.id, input.textId),
      snapshot,
    ),
  ),
  savePosition: reader.savePosition.handler(
    ({ input, path, context: { actor } }) =>
      getDatabase().transaction(async (transaction) => {
        await openText(transaction, actor.id, input.textId);

        return runOnce(
          transaction,
          { actor, path, input, result: positionSchema },
          () => savePosition(transaction, actor.id, input),
        );
      }),
  ),
  bookmarks: {
    list: reader.bookmarks.list.handler(({ input, context: { actor } }) =>
      getDatabase().transaction(
        (transaction) => listBookmarks(transaction, actor.id, input.textId),
        snapshot,
      ),
    ),
    create: reader.bookmarks.create.handler(
      ({ input, path, context: { actor } }) =>
        getDatabase().transaction((transaction) =>
          saveBookmark(transaction, { actor, path, input }, () =>
            createBookmark(transaction, actor.id, input),
          ),
        ),
    ),
    editNote: reader.bookmarks.editNote.handler(
      ({ input, path, context: { actor } }) =>
        getDatabase().transaction((transaction) =>
          editBookmarkNote(transaction, { actor, path, input }),
        ),
    ),
    remove: reader.bookmarks.remove.handler(
      ({ input, path, context: { actor } }) =>
        runOperation(
          { actor, path, input, result: z.null() },
          async (transaction) => {
            await removeBookmark(transaction, actor.id, input);
            return null;
          },
        ),
    ),
  },
  settings: reader.settings.handler(({ context: { actor } }) =>
    getDatabase().transaction(
      (transaction) => readSettings(transaction, actor.id),
      snapshot,
    ),
  ),
  saveSettings: reader.saveSettings.handler(({ input, context: { actor } }) =>
    getDatabase().transaction((transaction) =>
      saveSettings(transaction, actor.id, input),
    ),
  ),
  ask: reader.ask.handler(({ input, signal: request, context: { actor } }) =>
    runLatest({ kind: "ask", readerId: actor.id, request }, async (signal) => {
      const { text, settings } = await getDatabase().transaction(
        (transaction) => admitQuestion(transaction, actor.id, input, signal),
      );

      signal.throwIfAborted();
      return askReader(text, input, settings, signal);
    }),
  ),
  speak: reader.speak.handler(
    ({ input, signal: request, context: { actor } }) =>
      runLatest(
        { kind: "speak", readerId: actor.id, request },
        async (signal) => {
          const text = await getDatabase().transaction(
            (transaction) =>
              openVersion(transaction, actor.id, input.textId, input.digest),
            snapshot,
          );

          return speak(text, input, signal);
        },
      ),
  ),
};
