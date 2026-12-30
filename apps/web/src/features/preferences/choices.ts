import type { WorkSummary } from "@fabula/contracts/catalog";
import {
  maxFavoriteWorks,
  type Preferences,
  sameInterests,
} from "@fabula/contracts/preferences";

export type Choices = Pick<Preferences, "genres" | "favorites">;

export const workIds = (works: WorkSummary[]) => works.map(({ id }) => id);

export const sameChoices = (left: Choices, right: Choices) =>
  sameInterests(left.genres, right.genres) &&
  sameInterests(workIds(left.favorites), workIds(right.favorites));

const isFavorite = (favorites: WorkSummary[], { id }: WorkSummary) =>
  favorites.some((favorite) => favorite.id === id);

export const isLocked = (favorites: WorkSummary[], work: WorkSummary) =>
  favorites.length >= maxFavoriteWorks && !isFavorite(favorites, work);

export const toggleFavorite = (favorites: WorkSummary[], work: WorkSummary) =>
  isFavorite(favorites, work)
    ? favorites.filter(({ id }) => id !== work.id)
    : [...favorites, work];
