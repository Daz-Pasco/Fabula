import { PageHeader } from "@fabula/ui/components/page-header";
import { RollingNumber } from "@fabula/ui/components/rolling-number";
import { Button } from "@fabula/ui/primitives/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import type { Ref } from "react";
import { useApp } from "../../app/context";
import {
  type ChangeSearch,
  type ExploreSearch,
  hasFilters,
} from "./explore-search";
import { GenreFilter } from "./genre-filter";
import { LengthSelect } from "./length-select";
import { SearchForm } from "./search-form";
import { SortSelect } from "./sort-select";

export function ExploreHeader({
  search,
  total,
  allGenresRef,
  onChange,
  onClear,
}: {
  search: ExploreSearch;
  total: number;
  allGenresRef: Ref<HTMLButtonElement>;
  onChange: ChangeSearch;
  onClear: () => void;
}) {
  const { orpc } = useApp();
  const { data: genres } = useSuspenseQuery(orpc.catalog.genres.queryOptions());

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="Explore"
        description={
          <span className="tabular-nums">
            <RollingNumber value={total} /> {total === 1 ? "book" : "books"}
          </span>
        }
        action={
          <div className="flex min-w-0 flex-wrap items-center gap-1 max-sm:-ml-2.5">
            <SearchForm
              query={search.query}
              onChange={(query) => onChange({ query })}
            />
            <LengthSelect
              value={search.maxPages}
              onChange={(maxPages) => onChange({ maxPages })}
            />
            <SortSelect
              value={search.sort}
              onChange={(sort) => onChange({ sort })}
            />
          </div>
        }
      />
      <div className="flex min-w-0 items-center gap-3">
        <GenreFilter
          allRef={allGenresRef}
          genres={genres}
          value={search.genre}
          onChange={(genre) => onChange({ genre })}
        />
        {hasFilters(search) ? (
          <Button
            variant="muted"
            size="sm"
            className="animate-pop-in"
            onClick={onClear}
          >
            <X aria-hidden="true" />
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
