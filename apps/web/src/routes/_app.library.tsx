import { Pagination } from "@fabula/ui/components/pagination";
import {
  onlineManager,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import {
  createFileRoute,
  stripSearchParams,
  useRouter,
} from "@tanstack/react-router";
import type { ColumnVisibilityState } from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { useApp } from "../app/context";
import { pageTitle } from "../app/page-title";
import { createEntryDialogControllers } from "../features/library/entry-dialog-controllers";
import { EntryDialogs } from "../features/library/entry-dialogs";
import { LibraryEmpty } from "../features/library/library-empty";
import { LibraryGrid } from "../features/library/library-grid";
import { LibraryHeader } from "../features/library/library-header";
import {
  libraryLoaderOptions,
  libraryQuery,
} from "../features/library/library-query";
import {
  defaultLibrarySearch,
  librarySearchSchema,
  toListInput,
} from "../features/library/library-search";
import { LibraryTable } from "../features/library/library-table";
import { LoadFailure } from "../shared/load-failure";
import { useOnline } from "../shared/use-online";
import { usePagedSearch } from "../shared/use-paged-search";

export const Route = createFileRoute("/_app/library")({
  validateSearch: librarySearchSchema,
  search: { middlewares: [stripSearchParams(defaultLibrarySearch)] },
  loaderDeps: ({ search }) => toListInput(search),
  loader: ({ context: { orpc, queryClient }, deps }) =>
    queryClient.query({
      ...libraryQuery(orpc, deps),
      ...libraryLoaderOptions(),
    }),
  head: () => pageTitle("Library"),
  component: LibraryPage,
  errorComponent: UnavailableLibrary,
  codeSplitGroupings: [["component", "errorComponent"]],
});

function LibraryPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { orpc } = useApp();
  const { data } = useSuspenseQuery(libraryQuery(orpc, toListInput(search)));
  const { chosen, isPending, change, rearrange } = usePagedSearch(
    search,
    navigate,
  );
  const [dialogs] = useState(createEntryDialogControllers);
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const isTable = search.view === "table";
  const pagination = (
    <Pagination
      className={isTable ? "mt-0 px-4 py-3" : undefined}
      page={isPending ? chosen.page : data.page}
      pageSize={data.pageSize}
      total={data.total}
      totalPages={data.totalPages}
      onChange={(page) => change({ page })}
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <LibraryHeader
        search={chosen}
        total={data.total}
        onChange={change}
        onViewChange={(view) => rearrange({ view })}
      />
      {data.total === 0 ? (
        <LibraryEmpty
          isFiltered={search.state !== null}
          onShowAll={() => change({ state: null })}
        />
      ) : isTable ? (
        <LibraryTable
          entries={data.items}
          isPending={isPending}
          order={chosen}
          onOrderChange={change}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          dialogs={dialogs}
          footer={pagination}
        />
      ) : (
        <div className="flex flex-col">
          <LibraryGrid
            entries={data.items}
            isPending={isPending}
            updateDialog={dialogs.update}
          />
          {pagination}
        </div>
      )}
      <EntryDialogs {...dialogs} />
    </div>
  );
}

function UnavailableLibrary() {
  const isOnline = useOnline();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const { orpc } = useApp();
  const { chosen, change, rearrange } = usePagedSearch(search, navigate);
  const { refetch, isFetching } = useQuery({
    ...libraryQuery(orpc, toListInput(search)),
    enabled: false,
    retry: false,
  });

  useEffect(() => {
    if (isOnline) return;

    return onlineManager.subscribe((online) => {
      if (online) void router.invalidate();
    });
  }, [isOnline, router]);

  async function retry() {
    const { isSuccess } = await refetch();

    if (isSuccess) await router.invalidate();
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <LibraryHeader
        search={chosen}
        onChange={change}
        onViewChange={(view) => rearrange({ view })}
      />
      {isOnline ? (
        <LoadFailure
          message="Could not load your library."
          isRetrying={isFetching}
          onRetry={() => void retry()}
        />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          Offline
        </p>
      )}
    </div>
  );
}
