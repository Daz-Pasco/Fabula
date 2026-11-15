import {
  preferencesUpdateSchema,
  sameInterests,
} from "@fabula/contracts/preferences";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { nextRevision } from "@fabula/db/revision";
import { NotFoundError } from "../../../platform/failures";
import { canonicalGenres, selectWorks } from "../../catalog";
import { readPreferences } from "../../preferences";
import { insertAction } from "../queries/actions";
import { defineTool } from "./define-tool";

async function readFavorites(transaction: Transaction, ids: string[]) {
  const works = new Map(
    (await selectWorks(transaction, ids)).map((work) => [work.id, work]),
  );

  return ids.map((id) => {
    const work = works.get(id);

    if (!work) throw new NotFoundError();

    return { id, title: work.title, authors: work.authors };
  });
}

function changed(requested: string[] | undefined, saved: string[]) {
  return requested && !sameInterests(requested, saved) ? requested : undefined;
}

export const proposePreferencesChange = defineTool({
  name: "proposePreferencesChange",
  description:
    "Prepare a change of interests that the reader explicitly requested, for their review. Each list replaces the current one: include what stays, and leave out a list that does not change. Genres use the catalog's names.",
  input: preferencesUpdateSchema
    .partial({ genres: true, favoriteWorkIds: true })
    .refine(({ genres, favoriteWorkIds }) => genres ?? favoriteWorkIds, {
      error: "Change the genres, the favorite books or both.",
    }),
  proposes: true,
  prepare: async (_run, input) => input,
  apply: async (
    transaction,
    run,
    { expectedRevision, genres: requestedGenres, favoriteWorkIds },
  ) => {
    const current = await readPreferences(transaction, run.actor.id);

    nextRevision(current.revision, expectedRevision);

    const genres = changed(
      requestedGenres &&
        (await canonicalGenres(transaction, requestedGenres, current.genres)),
      current.genres,
    );
    const workIds = changed(
      favoriteWorkIds,
      current.favorites.map(({ id }) => id),
    );

    if (!genres && !workIds) throw new ConflictError();

    const favorites =
      workIds && (await readFavorites(transaction, [...new Set(workIds)]));

    await insertAction(transaction, {
      runId: run.id,
      change: {
        kind: "preferences",
        expectedRevision,
        genres: genres ?? current.genres,
        favoriteWorkIds: (favorites ?? current.favorites).map(({ id }) => id),
      },
      summary: { kind: "preferences", genres, favorites },
    });

    return { outcome: "proposed", change: { genres, favorites } };
  },
});
