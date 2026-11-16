import { infiniteQueryOptions } from "@tanstack/react-query";
import type { AppOrpc } from "../../app/rpc";
import { typingPause } from "../../shared/typing-pause";

export const shelfSize = 24;

export type Shelf =
  | { kind: "catalog" }
  | { kind: "genres"; genres: string[] }
  | { kind: "search"; query: string };

function readPage(
  orpc: AppOrpc,
  shelf: Shelf,
  page: number,
  signal: AbortSignal,
) {
  const request = { page, pageSize: shelfSize };

  switch (shelf.kind) {
    case "search":
      return orpc.catalog.discover.call(
        { ...request, query: shelf.query },
        { signal },
      );
    case "catalog":
      return orpc.catalog.discover.call(
        { ...request, sort: "title" },
        { signal },
      );
    case "genres":
      return orpc.catalog.byGenres.call(
        { ...request, genres: shelf.genres.toReversed() },
        { signal },
      );
  }
}

export function shelfQuery(orpc: AppOrpc, shelf: Shelf) {
  return infiniteQueryOptions({
    queryKey: ["shelf", shelf],
    queryFn: async ({ pageParam: page, signal }) => {
      if (shelf.kind === "search" && page === 1) await typingPause(signal);

      return readPage(orpc, shelf, page, signal);
    },
    initialPageParam: 1,
    getNextPageParam: ({ page, totalPages }) =>
      page < totalPages ? page + 1 : undefined,
    select: ({ pages }) => ({
      works: pages.flatMap(({ items }) => items),
      total: pages[0]?.total ?? 0,
    }),
    staleTime: Number.POSITIVE_INFINITY,
  });
}
