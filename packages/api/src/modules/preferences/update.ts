import {
  neverSaved,
  type PreferencesUpdate,
  sameInterests,
} from "@fabula/contracts/preferences";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { nextRevision } from "@fabula/db/revision";
import { NotFoundError } from "../../platform/failures";
import { canonicalGenres, worksExist } from "../catalog";
import { lockRevision, replaceFavorites, writePreferences } from "./queries";
import { readPreferences } from "./read";

export async function updatePreferences(
  transaction: Transaction,
  userId: string,
  { expectedRevision, ...change }: PreferencesUpdate,
) {
  const workIds = [...new Set(change.favoriteWorkIds)];
  const current = await lockRevision(transaction, userId);

  if (current === undefined) throw new ConflictError();

  const revision = nextRevision(current, expectedRevision);
  const saved = await readPreferences(transaction, userId);
  const genres = await canonicalGenres(
    transaction,
    change.genres,
    saved.genres,
  );

  if (neverSaved(saved) && !(genres.length && workIds.length)) {
    throw new ConflictError();
  }

  const savedIds = saved.favorites.map(({ id }) => id);

  if (sameInterests(genres, saved.genres) && sameInterests(workIds, savedIds)) {
    return saved;
  }

  if (!(await worksExist(transaction, workIds))) throw new NotFoundError();

  await writePreferences(transaction, userId, { genres, revision });
  await replaceFavorites(transaction, userId, workIds);

  return readPreferences(transaction, userId);
}
