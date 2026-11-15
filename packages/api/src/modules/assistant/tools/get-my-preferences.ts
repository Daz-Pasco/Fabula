import { getDatabase, snapshot } from "@fabula/db/connection";
import { z } from "zod";
import { readPreferences } from "../../preferences";
import { defineTool } from "./define-tool";
import { forChange } from "./shared";

export const getMyPreferences = defineTool({
  name: "getMyPreferences",
  description:
    "Read the reader's interests, genres and favorite books, with their revision.",
  input: z.object({ forChange }),
  prepare: async (run, { forChange }) => ({
    forChange,
    preferences: await getDatabase().transaction(
      (transaction) => readPreferences(transaction, run.actor.id),
      snapshot,
    ),
  }),
  unlocks: ({ forChange }) => (forChange ? "proposePreferencesChange" : null),
  apply: async (
    _transaction,
    _run,
    { preferences: { genres, favorites, revision } },
  ) => ({
    genres,
    favorites: favorites.map(({ id, title, authors }) => ({
      id,
      title,
      authors,
    })),
    revision,
  }),
});
