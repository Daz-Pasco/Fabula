import type { WorkSummary } from "@fabula/contracts/catalog";
import { Badge } from "@fabula/ui/primitives/badge";
import { BookCard } from "../../shared/books/book-card";
import { BookGrid } from "../../shared/books/book-grid";
import { useFlyingWork } from "../../shared/books/use-flying-work";
import type { ExploreSearch } from "./explore-search";

export function WorkGrid({
  works,
  search,
  isPending,
}: {
  works: WorkSummary[];
  search: ExploreSearch;
  isPending: boolean;
}) {
  const flyingWork = useFlyingWork();

  return (
    <BookGrid isPending={isPending}>
      {works.map((work, index) => (
        <BookCard
          key={work.id}
          work={work}
          index={index}
          state={{ explore: search }}
          flies={work.id === flyingWork}
          caption={
            <span className="flex h-5 flex-wrap gap-1 overflow-hidden">
              {work.genres.map((genre) => (
                <Badge key={genre} variant="muted" shape="pill">
                  {genre}
                </Badge>
              ))}
            </span>
          }
        />
      ))}
    </BookGrid>
  );
}
