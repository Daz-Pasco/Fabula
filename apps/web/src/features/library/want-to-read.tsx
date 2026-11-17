import { buttonVariants } from "@fabula/ui/variants/button";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useApp } from "../../app/context";
import { BookCard } from "../../shared/books/book-card";
import { BookRow } from "../../shared/books/book-row";
import { LoadFailure } from "../../shared/load-failure";
import { PageSection } from "../../shared/page-section";
import { wantToReadQuery } from "./library-query";

export function WantToRead() {
  const { orpc } = useApp();
  const { data, errorUpdateCount, isFetching, refetch } = useQuery(
    wantToReadQuery(orpc),
  );

  if (data ? !data.items.length : !errorUpdateCount) return null;

  return (
    <PageSection
      id="want-to-read-title"
      title="Want to read"
      action={
        <Link
          to="/library"
          search={{ state: "wishlist" }}
          className={buttonVariants({
            variant: "muted",
            size: "sm",
            className: "-mr-1.5",
          })}
        >
          My library
          <ArrowRight aria-hidden="true" data-icon="inline-end" />
        </Link>
      }
    >
      {data ? (
        <BookRow>
          {data.items.map(({ id, work }, index) => (
            <BookCard key={id} work={work} index={index} copy />
          ))}
        </BookRow>
      ) : (
        <LoadFailure
          message="Could not load the books you want to read."
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      )}
    </PageSection>
  );
}
