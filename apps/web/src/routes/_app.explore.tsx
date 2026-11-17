import { EmptyState } from "@fabula/ui/components/empty-state";
import { Pagination } from "@fabula/ui/components/pagination";
import { Button } from "@fabula/ui/primitives/button";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { BookSearch } from "lucide-react";
import { useRef } from "react";
import { useApp } from "../app/context";
import { pageTitle } from "../app/page-title";
import { ExploreHeader } from "../features/catalog/explore-header";
import {
  defaultExploreSearch,
  exploreSearchSchema,
  noFilters,
  toDiscoveryInput,
} from "../features/catalog/explore-search";
import { WorkGrid } from "../features/catalog/work-grid";
import { usePagedSearch } from "../shared/use-paged-search";

export const Route = createFileRoute("/_app/explore")({
  validateSearch: exploreSearchSchema,
  search: { middlewares: [stripSearchParams(defaultExploreSearch)] },
  loaderDeps: ({ search }) => toDiscoveryInput(search),
  loader: ({ context: { orpc, queryClient }, deps }) =>
    Promise.all([
      queryClient.query(
        orpc.catalog.discover.queryOptions({
          input: deps,
          staleTime: "static",
        }),
      ),
      queryClient.query(
        orpc.catalog.genres.queryOptions({ staleTime: "static" }),
      ),
    ]),
  head: () => pageTitle("Explore"),
  component: ExplorePage,
});

function ExplorePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { orpc } = useApp();
  const { data } = useSuspenseQuery(
    orpc.catalog.discover.queryOptions({ input: toDiscoveryInput(search) }),
  );
  const { chosen, isPending, change } = usePagedSearch(search, navigate);
  const allGenres = useRef<HTMLButtonElement>(null);

  function clear() {
    change(noFilters);
    allGenres.current?.focus();
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ExploreHeader
        search={chosen}
        total={data.total}
        allGenresRef={allGenres}
        onChange={change}
        onClear={clear}
      />
      {data.items.length ? (
        <div className="flex min-w-0 flex-col gap-8">
          <WorkGrid works={data.items} search={search} isPending={isPending} />
          <Pagination
            className="mt-0"
            page={isPending ? chosen.page : data.page}
            totalPages={data.totalPages}
            total={data.total}
            pageSize={data.pageSize}
            onChange={(page) => change({ page })}
          />
        </div>
      ) : (
        <EmptyState
          icon={<BookSearch aria-hidden="true" />}
          title="No books match these filters"
          description="Try another title, author, or a broader selection."
          action={
            <Button variant="outline" onClick={clear}>
              Show all books
            </Button>
          }
        />
      )}
    </div>
  );
}
