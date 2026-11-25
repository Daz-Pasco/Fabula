import { useSuspenseQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";

export function useGenreOptions(chosen: string[]) {
  const { orpc } = useApp();
  const { data } = useSuspenseQuery(orpc.catalog.genres.queryOptions());
  const byCount = data.toSorted(
    (left, right) =>
      right.count - left.count || left.genre.localeCompare(right.genre),
  );

  return [...new Set([...byCount.map(({ genre }) => genre), ...chosen])];
}
