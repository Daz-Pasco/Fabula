import type { Transaction } from "@fabula/db/connection";
import { NotFoundError } from "../../platform/failures";
import { selectGenres } from "./queries";

const fold = (genre: string) => genre.trim().toLowerCase();

export async function canonicalGenres(
  transaction: Transaction,
  genres: string[],
  saved: string[] = [],
) {
  if (!genres.length) return [];

  const known = await selectGenres(transaction);
  const labels = new Map(
    [...saved, ...known.map(({ genre }) => genre)].map((genre) => [
      fold(genre),
      genre,
    ]),
  );

  return [
    ...new Set(
      genres.map((genre) => {
        const label = labels.get(fold(genre));

        if (!label) throw new NotFoundError();

        return label;
      }),
    ),
  ];
}

export async function findGenre(transaction: Transaction, genre: string) {
  const wanted = fold(genre);
  if (!wanted) return "";

  const known = await selectGenres(transaction);
  return known.find((item) => fold(item.genre) === wanted)?.genre;
}
