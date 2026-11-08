import {
  type Preferences,
  unsavedRevision,
} from "@fabula/contracts/preferences";
import type { Transaction } from "@fabula/db/connection";
import { toSummary } from "../catalog";
import { selectFavorites, selectPreferences } from "./queries";

export async function readPreferences(
  transaction: Transaction,
  userId: string,
): Promise<Preferences> {
  const saved = await selectPreferences(transaction, userId);

  if (!saved) return { genres: [], favorites: [], revision: unsavedRevision };

  const favorites = await selectFavorites(transaction, userId);

  return {
    genres: saved.genres,
    favorites: favorites.map(toSummary),
    revision: saved.revision,
  };
}
