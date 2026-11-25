import type { WorkSummary } from "@fabula/contracts/catalog";
import { EmptyState } from "@fabula/ui/components/empty-state";
import { Button } from "@fabula/ui/primitives/button";
import { Skeleton } from "@fabula/ui/primitives/skeleton";
import { ToggleCover } from "@fabula/ui/primitives/toggle-cover";
import { ToggleGroup } from "@fabula/ui/primitives/toggle-group";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { BookCover } from "../../shared/books/book-cover";
import { BookGrid } from "../../shared/books/book-grid";
import { LoadFailure } from "../../shared/load-failure";
import { isLocked, toggleFavorite, workIds } from "./choices";
import { offeredCover } from "./shelf-landing";
import { type Shelf, shelfQuery, shelfSize } from "./shelf-query";

export function OfferedBooks({
  shelf,
  favorites,
  onChange,
}: {
  shelf: Shelf;
  favorites: WorkSummary[];
  onChange: (favorites: WorkSummary[]) => void;
}) {
  const { orpc } = useApp();
  const books = useInfiniteQuery({
    ...shelfQuery(orpc, shelf),
    placeholderData: keepPreviousData,
  });

  if (!books.data) {
    return books.errorUpdateCount ? (
      <LoadFailure
        message="Could not load the books."
        isRetrying={books.isFetching}
        onRetry={() => books.refetch()}
      />
    ) : (
      <PendingBooks />
    );
  }

  const { works, total } = books.data;

  if (!total) {
    if (books.isPlaceholderData) return <PendingBooks />;

    return (
      <EmptyState
        title={
          shelf.kind === "search"
            ? `No book matches “${shelf.query}”`
            : "No books here"
        }
        description="Try another title, or only the author’s last name."
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p role="status" className="text-sm text-muted-foreground tabular-nums">
        Showing {works.length} of {total} {total === 1 ? "book" : "books"}
      </p>
      <ToggleGroup
        multiple
        aria-label="Books"
        value={workIds(favorites)}
        disabled={books.isPlaceholderData}
        className="block w-full"
      >
        <BookGrid isPending={books.isPlaceholderData} keepFocus>
          {works.map((work) => (
            <ToggleCover
              key={work.id}
              value={work.id}
              disabled={isLocked(favorites, work)}
              onPressedChange={() => onChange(toggleFavorite(favorites, work))}
              cover={<BookCover work={work} />}
              className={
                books.isPlaceholderData && !isLocked(favorites, work)
                  ? "data-disabled:opacity-100"
                  : undefined
              }
              {...offeredCover(work.id)}
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span
                  title={work.title}
                  className="line-clamp-2 text-sm font-medium"
                >
                  {work.title}
                </span>
                <span className="line-clamp-1 text-xs text-muted-foreground">
                  {work.authors.join(", ")}
                </span>
              </span>
            </ToggleCover>
          ))}
        </BookGrid>
      </ToggleGroup>
      {total > shelfSize ? (
        <div className="flex flex-col items-center gap-3 pt-4">
          {books.isFetchNextPageError ? (
            <p role="alert" className="text-sm text-destructive">
              Could not load more books.
            </p>
          ) : null}
          <Button
            variant="outline"
            disabled={
              !books.hasNextPage || books.isFetching || books.isPlaceholderData
            }
            focusableWhenDisabled
            onClick={() => books.fetchNextPage()}
          >
            {books.isFetchNextPageError ? "Try again" : "Show more books"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function PendingBooks() {
  return (
    <BookGrid isPending={false}>
      {[1, 2, 3, 4, 5, 6, 7, 8].map((place) => (
        <div key={place} className="flex flex-col gap-2">
          <Skeleton className="aspect-2/3 h-auto w-full rounded-md" />
          <Skeleton className="h-3.5 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </BookGrid>
  );
}
