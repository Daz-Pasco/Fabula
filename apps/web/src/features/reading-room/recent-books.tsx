import { useQuery } from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { LoadFailure } from "../../shared/load-failure";
import { PageSection } from "../../shared/page-section";
import { NothingOpened } from "./nothing-opened";
import { RecentBook } from "./recent-book";
import { recentBooksQuery } from "./recent-books-query";

export function RecentBooks() {
  const { orpc } = useApp();
  const { data, errorUpdateCount, isFetching, isRefetchError, refetch } =
    useQuery(recentBooksQuery(orpc));

  if (!data || (isRefetchError && !data.items.length)) {
    return (
      <PageSection id="recent-books-title" title="Continue reading">
        {errorUpdateCount ? (
          <LoadFailure
            message="Could not load your recent books."
            isRetrying={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            Loading your recent books…
          </p>
        )}
      </PageSection>
    );
  }

  return data.items.length ? (
    <PageSection id="recent-books-title" title="Continue reading">
      <ul className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
        {data.items.map((book, index) => (
          <RecentBook key={book.textId} book={book} isFirst={index === 0} />
        ))}
      </ul>
    </PageSection>
  ) : (
    <NothingOpened />
  );
}
