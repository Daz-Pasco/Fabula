import { selectionSize } from "@fabula/contracts/recommendations";
import { EmptyState } from "@fabula/ui/components/empty-state";
import { Badge } from "@fabula/ui/primitives/badge";
import { Skeleton } from "@fabula/ui/primitives/skeleton";
import { buttonVariants } from "@fabula/ui/variants/button";
import { useQuery } from "@tanstack/react-query";
import { Link, useHydrated } from "@tanstack/react-router";
import { ArrowRight, Compass } from "lucide-react";
import { useApp } from "../../app/context";
import { BookCard } from "../../shared/books/book-card";
import { BookRow } from "../../shared/books/book-row";
import { useFlyingWork } from "../../shared/books/use-flying-work";
import { LoadFailure } from "../../shared/load-failure";
import { PageSection } from "../../shared/page-section";
import { membershipQuery } from "../library/membership-query";
import { SaveBookButton } from "../library/save-book-button";
import { MethodInfo } from "./method-info";
import { recommendationsQuery } from "./recommendations-query";
import {
  selectedBooks,
  selectionMethod,
  selectionNotice,
  selectionTitle,
} from "./selection-text";

export function RecommendedBooks() {
  const { orpc } = useApp();
  const recommendations = useQuery(recommendationsQuery(orpc));
  const isHydrated = useHydrated();
  const selection = isHydrated ? recommendations.data : undefined;
  const method = selection && selectionMethod(selection);

  function showBooks() {
    if (selection) return <Selection books={selectedBooks(selection)} />;
    if (isHydrated && recommendations.errorUpdateCount) {
      return (
        <LoadFailure
          message="Could not load your recommendations."
          isRetrying={recommendations.isFetching}
          onRetry={() => recommendations.refetch()}
        />
      );
    }

    return <PendingSelection />;
  }

  return (
    <PageSection
      id="selection-title"
      title={selection ? selectionTitle(selection) : "Recommended for you"}
      description={
        selection?.outcome === "editorial"
          ? selectionNotice(selection)
          : undefined
      }
      info={method ? <MethodInfo>{method}</MethodInfo> : undefined}
      action={
        <Link
          to="/explore"
          className={buttonVariants({
            variant: "muted",
            size: "sm",
            className: "-mr-1.5",
          })}
        >
          Explore
          <ArrowRight aria-hidden="true" data-icon="inline-end" />
        </Link>
      }
    >
      {showBooks()}
    </PageSection>
  );
}

function Selection({ books }: { books: ReturnType<typeof selectedBooks> }) {
  if (books.length) return <SelectedBooks books={books} />;

  return (
    <EmptyState
      icon={<Compass aria-hidden="true" />}
      title="Nothing left to recommend"
      description="Every book in the catalog is already in your library or among your favorites."
    />
  );
}

function SelectedBooks({ books }: { books: ReturnType<typeof selectedBooks> }) {
  const { orpc } = useApp();
  const membership = useQuery(
    membershipQuery(
      orpc,
      books.map(({ work }) => work.id),
    ),
  );
  const savedIds = new Set(membership.data);
  const flyingWork = useFlyingWork();

  return (
    <BookRow>
      {books.map(({ work, why }, index) => (
        <BookCard
          key={work.id}
          work={work}
          index={index}
          flies={work.id === flyingWork}
          caption={
            <span className="flex flex-wrap gap-1">
              {why.map((reason) => (
                <Badge key={reason} variant="muted" shape="pill">
                  {reason}
                </Badge>
              ))}
            </span>
          }
          action={
            membership.isPending ? undefined : (
              <SaveBookButton work={work} isSaved={savedIds.has(work.id)} />
            )
          }
        />
      ))}
    </BookRow>
  );
}

const places = Array.from({ length: selectionSize }, (_, place) => place);

function PendingSelection() {
  return (
    <BookRow>
      {places.map((place) => (
        <div key={place} className="flex flex-col gap-2.5">
          <Skeleton className="aspect-2/3 h-auto rounded-md" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </BookRow>
  );
}
