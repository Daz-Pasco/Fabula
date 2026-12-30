import { PageHeader } from "@fabula/ui/components/page-header";
import { RollingNumber } from "@fabula/ui/components/rolling-number";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import type { ChangeLibrarySearch, LibrarySearch } from "./library-search";
import { LibrarySortSelect } from "./library-sort-select";
import { StateFilter } from "./state-filter";
import { ViewControl } from "./view-control";

export function LibraryHeader({
  search,
  total,
  onChange,
  onViewChange,
}: {
  search: LibrarySearch;
  total?: number;
  onChange: ChangeLibrarySearch;
  onViewChange: (view: LibrarySearch["view"]) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="My library"
        description={
          total === undefined ? undefined : (
            <span className="tabular-nums">
              <RollingNumber value={total} /> {total === 1 ? "book" : "books"}
            </span>
          )
        }
        action={
          <div className="flex min-w-0 flex-wrap items-center gap-2 max-sm:-ml-2.5">
            <LibrarySortSelect value={search} onChange={onChange} />
            <ViewControl value={search.view} onChange={onViewChange} />
            <Link to="/explore" className={buttonVariants()}>
              <Plus aria-hidden="true" />
              <span className="max-sm:sr-only">Add books</span>
            </Link>
          </div>
        }
      />
      <StateFilter
        value={search.state}
        onChange={(state) => onChange({ state })}
      />
    </div>
  );
}
