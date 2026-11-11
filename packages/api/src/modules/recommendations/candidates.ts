import type { CatalogFilter } from "@fabula/contracts/catalog";
import type { Transaction } from "@fabula/db/connection";
import { listMatchingWorks } from "../catalog";
import { readLibrarySignals } from "../library";
import { readPreferences } from "../preferences";

export async function readCandidates(
  transaction: Transaction,
  userId: string,
  filter: CatalogFilter,
) {
  const { genres, favorites } = await readPreferences(transaction, userId);
  const { liked, known } = await readLibrarySignals(transaction, userId);
  const works = await listMatchingWorks(transaction, filter);
  const favoriteIds = favorites.map((work) => work.id);
  const excluded = new Set([...favoriteIds, ...known]);

  return {
    candidates: new Map(
      works
        .filter((work) => !excluded.has(work.id))
        .map((work) => [work.id, work]),
    ),
    signals: { genres, favoriteIds, positiveRatingIds: liked },
  };
}
