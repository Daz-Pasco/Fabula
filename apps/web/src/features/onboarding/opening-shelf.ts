import type { Shelf } from "../preferences/shelf-query";

export function openingShelf(
  genres: { genre: string; count: number }[],
): Shelf {
  const [commonest] = genres.toSorted(
    (left, right) => right.count - left.count,
  );

  return commonest
    ? { kind: "genres", genres: [commonest.genre] }
    : { kind: "catalog" };
}
